// The hosted version: fetching, storage and start-up all happen in the reader's browser.
// Same steps as fetch() in weread.py. The key stays in this open page's memory unless the reader ticks “remember” (setup.js); replies are kept in IndexedDB.
{
  const LIMIT = 60, // at most 60 requests per run, 5 s apart; WeRead starts refusing after about 100 in a row
    GAP = 5;
  const opened = new Promise((ok, no) => {
    const q = indexedDB.open('weread-passport', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('kv');
    q.onsuccess = () => ok(q.result);
    q.onerror = () => no(q.error);
  });
  const db = async (mode, f) => {
    const t = (await opened).transaction('kv', mode),
      r = f(t.objectStore('kv'));
    return new Promise((ok, no) => {
      t.oncomplete = () => ok(r?.result);
      t.onerror = t.onabort = () => no(t.error);
    });
  };
  const save = (k, v) => db('readwrite', (s) => s.put(v, k));
  const read = async () => {
    const [keys, vals] = await Promise.all([db('readonly', (s) => s.getAllKeys()), db('readonly', (s) => s.getAll())]);
    const raw = { shelf: null, notebooks: null, years: {}, one: {} };
    keys.forEach((k, i) => (k.startsWith('one:') ? (raw.one[k.slice(4)] = vals[i]) : (raw[k] = vals[i])));
    return raw;
  };

  // Timers in a worker keep their pace when the tab is in the background
  const clock = new Worker('tick.js'),
    waiting = new Map();
  let ticks = 0;
  clock.onmessage = ({ data: id }) => {
    waiting.get(id)();
    waiting.delete(id);
  };
  const sleep = (s) =>
    new Promise((ok) => {
      waiting.set(++ticks, ok);
      clock.postMessage([ticks, s * 1000]);
    });

  class Stop extends Error {
    constructor(key, o = {}) {
      super(key);
      this.msg = [key, o];
    }
  }
  // steps: [have, needed] for each of the seven steps, null while not known; rev goes up when there is something new to draw
  const state = { running: false, msg: '', title: '', year: '', step: 0, steps: [], left: null, error: '', at: 0, rev: 0 };
  const say = (msg, title = '') => Object.assign(state, { msg, title });
  const LIB = Promise.all(['authors.txt', 'names.txt'].map((f) => fetch(f).then((r) => r.text())));

  const update = async (key) => {
    let n = 0;
    const call = async (api_name, p = {}) => {
      let code;
      for (const wait of [0, 30]) {
        if (n >= LIMIT) throw new Stop('limit');
        if (n) await sleep(GAP + wait);
        n++;
        let r;
        try {
          const a = await fetch('api/weread', {
            method: 'POST',
            headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
            body: JSON.stringify({ api_name, ...p }),
          });
          if (a.status === 401) throw new Stop('错：Key');
          if (a.status === 403 || a.status === 499) throw new Stop('错：太频繁'); // 499 is WeRead's "too many requests"; pushing on ends in 403
          r = a.ok ? await a.json() : { errcode: a.status };
        } catch (e) {
          if (e instanceof Stop) throw e;
          r = { errcode: 'network' };
        }
        if (!r.errcode) return r;
        code = r.errcode;
      }
      throw new Stop('错：没回复', { 代码: code });
    };

    const { years, one } = await read(),
      set = { web: 0, fin: 90, road: 15, ...store.get('wr-set', {}) },
      { day, today, isWeb } = Build;
    say('正在取书架');
    const raw = await call('/shelf/sync');
    await save('shelf', raw);
    const books = [];
    for (let cur, more = true; more;) {
      const r = await call('/user/notebooks', { count: 1000, ...(cur && { lastSort: cur }) });
      books.push(...(r.books || []));
      more = r.hasMore && r.books?.length;
      cur = r.books?.at(-1)?.sort;
    }
    await save('notebooks', books);

    // The latest year first, so there is something to look at after four requests
    say('正在取统计');
    const total = await call('/readdata/detail', { mode: 'overall' }),
      due = Object.entries(total.readTimes || {})
        .map(([s, sec]) => [day(s).slice(0, 4), +s, sec])
        .filter(([y, , sec]) => sec && (years[y]?.fetched || '') <= `${y}-12-31`) // a finished year is fetched only once
        .sort((a, b) => b[1] - a[1]);
    const annual = async (d) => {
      const [y, s] = d;
      years[y] = { ...(await call('/readdata/detail', { mode: 'annually', baseTime: s + 86400 * 160 })), fetched: today() };
      await save('years', years);
      due.splice(due.indexOf(d), 1);
    };
    const newest = () => Object.keys(years).sort().at(-1) || ''; // prettier-ignore
    if (due.length && due[0][0] >= newest()) await annual(due[0]);

    // What is still missing, most wanted first. Settings decide what counts as finished and as reading
    const shelf = new Map(raw.books.map((b) => [b.bookId, b])),
      notes = new Map(books.map((x) => [x.bookId, x])),
      far = (i) => Build.progress(shelf.get(i), notes.get(i), one[i]) || 0;
    const plan = () => {
      const last = newest() || today().slice(0, 4),
        done = new Map(),
        jobs = due.map((d) => ({ step: 2, sub: -d[0], id: d[0], year: d })),
        old = Object.keys(years).filter((y) => y !== last && !due.some((d) => d[0] === y)).length,
        steps = [[1, 1], [0, 0], [old, old + due.length], [0, 0], [0, 0], [0, 0], [0, 0]]; // prettier-ignore
      const want = (step, sub, i, part, api, stamp, p) => {
        steps[step][1]++;
        if (one[i]?.[part]?.stamp === stamp) steps[step][0]++;
        else jobs.push({ step, sub, id: i + part, i, part, api, stamp, p });
      };
      for (const y of Object.keys(years).sort()) for (const i of years[y].shareInfo?.finishReadingBookIds || []) done.set(i, y); // prettier-ignore
      for (const [i, b] of shelf) if (!b.finishReading && far(i) >= set.fin && !done.has(i)) done.set(i, day(b.readUpdateTime).slice(0, 4));
      for (const [i, y] of done) {
        const nb = notes.get(i) || {},
          now = y === last,
          most = -(now ? 0 : y * 1e5) - (nb.noteCount || 0) - (nb.reviewCount || 0);
        if (!shelf.has(i)) want(now ? 1 : 5, -9999, i, 'info', '/book/info', 0, { bookId: i });
        else if (isWeb(shelf.get(i)) && !set.web) continue;
        want(now ? 1 : 5, -y, i, 'detail', '/book/readinfo', 0, { bookId: i });
        want(now ? 3 : 6, most, i, 'words', '/book/chapterinfo', 0, { bookId: i });
        if (nb.reviewCount) want(now ? 3 : 6, most, i, 'thoughts', '/review/list/mine', nb.reviewCount, { bookid: i, count: 100 }); // shortcut: only the first 100 thoughts per book, add paging if someone writes more
        if (nb.noteCount) want(now ? 3 : 6, most, i, 'highlights', '/book/bookmarklist', nb.noteCount, { bookId: i });
      }
      for (const [i, b] of shelf) {
        const u = b.readUpdateTime;
        if (!u || b.finishReading || done.has(i) || (isWeb(b) && !set.web)) continue;
        const now = day(u).slice(0, 4) === last;
        if (notes.get(i)?.readingProgress == null) want(now ? 4 : 6, 1, i, 'progress', '/book/getprogress', u, { bookId: i });
        if (now && far(i) >= set.road) want(4, 0, i, 'detail', '/book/readinfo', u, { bookId: i });
      }
      state.year = last;
      state.steps = steps.map((s, k) => (due.length && k > 3 ? null : s)); // older years decide what steps 5 to 7 hold
      return jobs.sort((a, b) => a.step - b.step || a.sub - b.sub);
    };
    // One item that keeps failing must not block the rest; two in a row means WeRead is down
    const skip = new Set();
    let bad = false,
      since = 0;
    state.step = 0;
    for (let j; (j = plan().find((x) => !skip.has(x.id)));) {
      if (j.step !== state.step || ++since > 11) {
        since = 0;
        state.step = j.step;
        state.rev++;
      }
      say(j.year ? '正在取统计' : '正在取 ' + j.part, [...(shelf.get(j.i)?.title || '')].slice(0, 20).join(''));
      try {
        if (j.year) await annual(j.year);
        else {
          let r = await call(j.api, j.p);
          if (j.part === 'words') r = { n: (r.chapters || []).reduce((s, c) => s + (+c.wordCount || 0), 0) }; // only the total is kept; the chapter list of a long novel is 250 KB
          one[j.i] = { ...one[j.i], [j.part]: { stamp: j.stamp, data: r } };
          await save('one:' + j.i, one[j.i]);
        }
        bad = false;
      } catch (e) {
        if (e.message === 'limit') break;
        if (e.message !== '错：没回复' || bad) throw e;
        skip.add(j.id);
        bad = true;
      }
    }
    return plan().length;
  };

  const run = async (key) => {
    const lock = await navigator.wakeLock?.request('screen').catch(() => null); // a phone that locks its screen would stop the update
    try {
      state.left = await update(key);
    } catch (e) {
      state.error = e.message === 'limit' ? ['错：次数用完', {}] : e.msg || ['错：别的', { 类型: e.name }];
    }
    lock?.release();
    state.at = Date.now();
    state.rev++;
    state.running = false;
  };
  // Build the page's data from what this browser holds
  const covers = {};
  window.COVER = (i, draw) => (covers[i] && draw ? 'cover?url=' + encodeURIComponent(covers[i]) : covers[i] || '');
  const load = async () => {
    const raw = await read();
    if (!raw.shelf || !raw.notebooks || !Object.keys(raw.years).length) return;
    const [from, names] = await LIB;
    Object.assign(window, Build.build(raw, Build.library(from), Object.values(PLACES).map((v) => v.slice(3)), Build.english(names))); // prettier-ignore
    const put = (i, u) =>
      /^https:/.test(u || '') && !u.includes('default') && (covers[i] ??= u.includes('cdn.weread') ? u.replace('/s_', '/t6_') : u);
    raw.shelf.books.forEach((b) => put(b.bookId, b.cover));
    (raw.shelf.albums || []).forEach((x) => put('A' + x.albumInfo.albumId, x.albumInfo.cover));
    for (const i in raw.one) put(i, raw.one[i].info?.data?.cover);
  };
  addEventListener('beforeunload', (e) => state.running && e.preventDefault());

  // What setup.js asks weread.py for on a reader's own computer is answered here
  window.API = {
    status: () => state,
    start: async ({ key, noweb }) => {
      if (!/^[\w-]{12,200}$/.test(key)) return { ok: false, error: ['错：Key 样子', {}] };
      if (state.running) return { ok: false, error: ['错：正在更新', {}] };
      navigator.storage?.persist?.().catch(() => {}); // ask the browser not to drop the data when space runs low
      if (noweb != null) store.set('wr-set', { ...store.get('wr-set', {}), web: +!noweb });
      const go = () => {
        Object.assign(state, { running: true, left: null, error: '', step: 0 });
        say('正在取书架');
        return run(key);
      };
      // one update at a time, also across tabs
      const free = await new Promise((ok) =>
        navigator.locks ? navigator.locks.request('weread-passport', { ifAvailable: true }, (l) => (ok(!!l), l && go())) : (ok(true), go()),
      );
      return free ? { ok: true } : { ok: false, error: ['错：正在更新', {}] };
    },
    load,
    raw: read,
    set: (o) => (store.set('wr-set', { ...store.get('wr-set', {}), ...o }), { ok: true }),
    clear: async () => {
      (await opened).close();
      await new Promise((r) => (indexedDB.deleteDatabase('weread-passport').onsuccess = r));
      localStorage.clear();
      sessionStorage.clear();
    },
  };

  (async () => {
    document.querySelectorAll('link[data-late]').forEach((l) => (l.media = 'all'));
    try {
      await load();
    } catch (e) {
      console.error(e);
      state.error = ['错：生成', { 类型: e.name }];
    }
    for (const f of ['stamps', 'who', 'map', 'themes', 'app', 'setup']) {
      const s = document.createElement('script');
      s.src = f + '.js';
      s.async = false;
      document.body.append(s);
    }
  })();
}
