// The panel for pasting a key, and the bar that says how far fetching has got. On the reader's own computer weread.py
// adds it and answers api/*; in the hosted version web.js loads it and answers in its place (window.API).
// The key stays in this page's memory, so that the next round can start by itself, and is gone once the page is closed,
// unless the reader ticks “remember”: then this browser keeps it as wr-key until it is unticked, refused or cleared.
// With weread.py --background (s.auto) the program starts the rounds and has the key; this page only shows and sets them.
{
  const E = (t) => t.replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';'),
    X = (k, o) => E(txt(k, o));
  const D = document,
    d = D.createElement('dialog'),
    btn = Object.assign(D.createElement('button'), { id: 'bu' }),
    bar = D.createElement('div'),
    has = () => !!Object.keys(window.WR || {}).length;
  const q = (i) => d.querySelector('#' + i),
    web = window.API,
    api = async (u, o) => {
      if (web) return web[u.slice(4)]?.(o && JSON.parse(o.body)) || {};
      const r = await fetch(u, o);
      return { ok: r.ok, ...(await r.json().catch(() => ({}))) };
    },
    post = (u, o) =>
      api(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) }).catch(() => ({
        error: ['错：连不上'],
      })),
    say = (m) => (m ? txt(...m) : ''), // messages arrive as [key, values]
    sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  // What the last round did stays in the browser, so it can still be told after a refresh: { at, year, steps, left, error, next, hide }
  let key = store.get('wr-key', ''),
    s = {}, // api/status
    seen = 0, // the rev of the data on screen
    polling = false,
    quiet = false, // the bar was closed during this round
    L = {}, // api/log: { log: what each round brought, latest first, places: when each copy was last updated }
    more = false, // all of the log is shown, not just the latest
    swap = false, // the form is open to put another key in the Keychain: true, or why the last one was not kept
    run = store.get('wr-run', {});
  const gap = () => store.get('wr-gap', 2), // hours between rounds, 0 = not by itself
    step = (k, year) => txt(`步骤 ${k + 1}`, { 年: year || new Date().getFullYear() }),
    clock = (t) => {
      const day = (x) => new Date(x).toLocaleDateString('sv');
      return (day(t) === day(Date.now()) ? '' : md(day(t)) + ' ') + new Date(t).toTimeString().slice(0, 5);
    },
    near = (t) => {
      const day = (x) => new Date(x).setHours(12, 0, 0, 0),
        k = { '-1': '昨天几点', 0: '今天几点', 1: '明天几点' }[Math.round((day(t) - day(Date.now())) / 864e5)];
      return k ? txt(k, { 时间: new Date(t).toTimeString().slice(0, 5) }) : clock(t);
    },
    next = () =>
      !s.auto?.next ? txt(keyless() ? '等 Key' : '不自动') : s.auto.next * 1000 <= Date.now() ? txt('马上') : near(s.auto.next * 1000),
    keyless = () => ['错：Key', '错：没有 Key'].includes((s.error || L.log?.[0]?.error)?.[0]);
  const plan = () => {
    const wait = Math.max(gap(), run.error?.[0] === '错：太频繁' ? 3 : 0); // after a refusal, three hours have been enough
    run.next = key && gap() && (run.left || run.error) ? run.at + wait * 36e5 : 0;
    store.set('wr-run', run);
  };
  const note = () => {
    if (s.error?.[0] === '错：Key') store.set('wr-key', (key = ''));
    swap = !!s.error && !s.steps.length && (swap || s.error[0] === '错：新 Key') && s.error;
    const steps = s.steps.length ? s.steps : run.steps || []; // refused before it got as far as counting
    run = { at: s.at, year: s.year || run.year, steps, left: steps.reduce((n, x) => n + (x ? x[1] - x[0] : 0), 0), error: s.error };
    plan();
  };
  // Where things stand, in one or two sentences
  const news = () =>
    lines(
      run.error && say(run.error),
      run.left ? txt('还剩', { 项数: run.left, 轮数: Math.ceil(run.left / 55) }) : run.at && !run.error && txt('都取齐了'),
      s.auto
        ? s.auto.next && txt('下次更新', { 时间: next() })
        : run.next && key
          ? txt('自动继续时间', { 时间: clock(run.next) })
          : !!run.left && !key && txt('填 Key 接着取', { 时间: clock(run.at) }),
    );
  // One round in the log. Titles are taken from the page where it has them, so they follow its language
  const round = (e, k) => {
    const name = ([i, t]) => E((typeof ALL !== 'undefined' && ALL[i]?.t) || t),
      far = (a, b) => (b == null ? '' : ` ${a == null || a === b ? '' : a + '% → '}${b}%`),
      n = (e.read || []).length,
      why = e.error?.[0],
      notes = (h, r) => listed([h && of('几条划线', h), r && of('几条想法', r)].filter(Boolean)),
      rows = [
        ['翻过的书', (e.read || []).map((b) => name(b) + far(b[2], b[3])).join('<br>')],
        ['新写的', e.new && E(notes(...e.new))],
        ['新读完', (e.fin || []).map(name).join('<br>')],
        [
          '补以前的',
          Object.entries(e.old || {})
            .map(([p, [b, x]]) => X(`补 ${p}`, { 本数: b, 条数: x }))
            .join('<br>'),
        ],
        ['没更新', E(listed((e.miss || []).map((m) => m[LANG] || m.zh)))],
        ['接下来', !k && why && s.auto?.next && X('自动再试', { 时间: next() })],
      ].filter(([t, v]) => v || (!why && ['新写的', '新读完'].includes(t)));
    const got = comma(
      e.min > 0 && txt('那年时长', { 时长: hm(e.min) }),
      n && txt('翻过几本', { n }),
      e.fin?.length && txt('读完几本', { n: e.fin.length }),
    );
    return `<details${k ? '' : ' open'}><summary><b>${E(`${md(new Date(e.at).toLocaleDateString('sv'))} ${new Date(e.at).toTimeString().slice(0, 5)}`)}</b><span>${why ? E(say(e.error)) : E(got) || X('没有变化')}</span><i>${X(why ? (e.left == null ? '没取到' : '没取完') : e.miss?.length ? '没更新完' : '完成')}</i></summary><dl>${rows.map(([t, v]) => `<dt>${X(t)}</dt><dd>${v || X('没有')}</dd>`).join('')}</dl></details>`;
  };
  const story = async () => {
    if (!web) L = await api('api/log').catch(() => L);
    const a = L.log || [],
      e = a[0],
      rest = e?.left && (e.steps || []).map((x, k) => [x ? x[1] - x[0] : 0, k]).sort((x, y) => y[0] - x[0])[0];
    // the program may have been restarted since: the log still knows how the last round went
    if (s.auto && !s.running && e?.at > (run.at || 0))
      store.set('wr-run', (run = { at: e.at, steps: e.steps, left: e.left, error: e.error }));
    q('u-lg').hidden = !a.length;
    q('u-lg').innerHTML =
      `<div class="lh"><h3>${X('更新记录')}</h3>${a.length > 1 ? `<button type="button" id="u-cl">${X('清空记录')}</button>` : ''}</div>${rest ? `<p class="sub">${X('还剩几项', { 项数: e.left, 内容: step(rest[1]) })}</p>` : ''}${a
        .slice(0, more ? 500 : 10)
        .map(round)
        .join('')}${!more && a.length > 10 ? `<button type="button">${X('更早的')}</button>` : ''}`;
    const b = q('u-lg').querySelector(':scope > button');
    if (b) b.onclick = () => ((more = true), story());
    if (q('u-cl'))
      q('u-cl').onclick = async () => {
        if (!confirm(txt('清空记录确认', { 次数: a.length - 1 }))) return;
        const r = await post('api/clear', {});
        q('u-le').textContent = r.ok ? '' : say(r.error || ['错：没保存']);
        if (r.ok) story();
      };
    q('u-pl').innerHTML = s.auto ? (L.places || []).map((p) => `<li>${E(p[LANG] || p.zh)}<span>${E(comma(p.at && near(p.at), p.by?.[LANG]))}</span></li>`).join('') : ''; // prettier-ignore
    paint();
  };
  const paint = () => {
    const r = s.running ? s : run,
      now = s.running && s.steps?.[s.step],
      put = (e, v) => e.textContent === v || (e.textContent = v); // screen readers hear only what changed
    bar.hidden = !has() || d.open || !(s.running ? !quiet : run.at && !run.hide && (!s.auto || run.error));
    D.body.classList.toggle('rbar', !bar.hidden);
    put(bar.children[0], s.running ? txt('正在取', { 内容: step(s.step, s.year) }) : news());
    put(bar.children[1], now ? now.join(' / ') : '');
    put(bar.children[2], txt('详情'));
    bar.children[3].setAttribute('aria-label', txt('关闭'));
    bar.style.setProperty('--p', now?.[1] ? now[0] / now[1] : 0);
    q('kf').hidden = !!s.running || (!!s.auto && has() && !keyless() && !swap);
    if (swap.length) put(q('er'), say(swap));
    q('u-ky').hidden = !!s.running || keyless();
    put(q('u-sw'), txt(swap ? '不换了' : '换 Key'));
    q('u-sw').setAttribute('aria-expanded', !!swap);
    q('u-au').hidden = !s.auto || !has();
    if (s.auto) {
      put(q('u-ls'), L.log?.[0] ? near(L.log[0].at) : '');
      put(q('u-nx'), s.running ? txt('正在更新') : next());
      if (s.running) put(q('u-ge'), '');
      else if (keyless()) put(q('u-ge'), say(s.error || L.log[0].error));
      q('u-kg').disabled = !!s.running;
      q('u-ft').hidden = s.auto.every < 24;
      if (D.activeElement !== q('u-fq')) q('u-fq').value = s.auto.every;
      if (D.activeElement !== q('u-tm')) q('u-tm').value = s.auto.time;
    }
    q('u-rk').hidden = q('u-gp').hidden = !!s.auto;
    q('st').hidden = !!s.auto && !s.running;
    put(q('u-kn'), txt(web ? '填 Key 说明网页版' : swap ? '换 Key 说明' : s.auto ? '填 Key 说明后台' : '填 Key 说明'));
    q('k').required = !key;
    q('k').placeholder = key ? txt('Key 还在') : '';
    q('kc').textContent = has() ? txt('关闭') : en() ? '中文' : 'English';
    q('kx').hidden = !web || !has() || s.running;
    q('st').innerHTML = [0, 1, 2, 3, 4, 5, 6]
      .map((k) => {
        const n = r.steps?.[k],
          ok = n && n[0] >= n[1];
        return `<li${ok ? ' class="ok"' : ''}${s.running && s.step === k ? ' aria-current="step"' : ''}><span>${E(step(k, r.year))}</span><em>${ok ? X('取好了') : n ? n.join(' / ') : ''}</em></li>`;
      })
      .join('');
    put(q('pm'), s.running ? lines(txt(s.msg), s.title && quoted(s.title)) : s.auto && has() ? '' : run.at ? news() : txt('取数顺序'));
    q('pm').className = !s.running && run.error ? 'er' : '';
  };
  // New data goes onto the page without a reload, unless the reader is in the middle of something
  const free = () =>
      !has() ||
      (![...D.querySelectorAll('dialog[open]')].some((x) => x !== d) &&
        !Atlas.busy() &&
        !D.documentElement.matches('.tour') && // playing
        (d.open || !D.activeElement?.matches('input, select'))),
    script = (src) => new Promise((onload, onerror) => D.body.append(Object.assign(D.createElement('script'), { src, onload, onerror })));
  const fresh = async () => {
    const first = !has();
    seen = s.rev;
    try {
      await (web ? web.load() : script('data.js?' + s.rev));
      if (!first) D.dispatchEvent(new Event('data'));
      else if (has()) {
        D.querySelector('header.top').hidden = D.getElementById('p-year').hidden = false;
        await script('app.js'); // it had nothing to draw when the page opened
        d.close();
      }
    } catch (e) {
      console.error(e);
      q('er').textContent = txt('错：生成', { 类型: e.name || e.type });
    }
  };
  // Runs until the round is over and everything it fetched is on the page
  const poll = async () => {
    if (polling) return;
    polling = true;
    for (let open = true; ; await sleep(1500)) {
      try {
        s = await api('api/status');
      } catch {
        s = {};
        q('er').textContent = txt('错：连不上');
        break;
      }
      if (s.running) open = true;
      else if (open) {
        open = false;
        note();
      }
      if (s.rev !== seen && free()) await fresh();
      paint();
      if (!s.running && s.rev === seen) break;
    }
    polling = false;
    story();
  };
  const begin = async (noweb) => {
    const r = await post('api/start', { key, noweb });
    if (r.ok) {
      quiet = false;
      run.next = gap() ? Date.now() + gap() * 36e5 : 0; // if the page is closed or refreshed halfway, a remembered key does not start again at once
      store.set('wr-run', run);
      s = { auto: s.auto, running: true, step: 0, msg: '正在取书架', steps: run.steps, year: run.year };
      paint();
      poll();
    }
    return r;
  };
  setInterval(() => {
    if (s.auto) {
      // the program starts rounds by itself: see whether one is on, or has been
      if (!polling) api('api/status').then((r) => (r.running || r.rev !== seen || r.at !== s.at ? poll() : ((s = r), paint())), () => {}); // prettier-ignore
      return;
    }
    const { next } = store.get('wr-run', {}); // read again: another tab may have done a round since
    if (key && !s.running && gap() && next && Date.now() >= next) begin();
  }, 2e4);
  const draw = () => {
    d.innerHTML = `<form class="set"><div class="hd"><h2>${X(has() ? '更新标题' : '第一次标题')}</h2><button type="button" id="kc"></button></div>
<div id="u-au" hidden><div class="unow"><dl><div><dt>${X('上次')}</dt><dd id="u-ls"></dd></div><div><dt>${X('下次')}</dt><dd id="u-nx" aria-live="polite"></dd></div></dl><button type="button" class="go" id="u-kg">${X('现在更新')}</button></div>
<div class="uset"><label>${X('多久更新一次')}<select id="u-fq">${[4, 8, 24, 72, 168, 0].map((h) => `<option value="${h}">${!h ? X('不自动') : h < 24 ? X('每几小时', { n: h }) : X({ 24: '每天', 72: '每 3 天', 168: '每周' }[h])}</option>`).join('')}</select></label><label id="u-ft">${X('几点')}<input type="time" id="u-tm"></label></div>
<p class="er" id="u-ge" role="alert"></p><ul class="uat" id="u-pl"></ul>
<div class="ukey" id="u-ky"><span>${X('Key 在哪里')}</span><button type="button" id="u-sw" aria-controls="kf"></button></div></div>
<div id="kf"><ol><li>${X('第一步').replace('{链接}', `<a href="https://weread.qq.com/r/weread-skills" target="_blank" rel="noopener">${X('链接文字')}</a>`)}</li><li>${X('第二步')}</li></ol>
<label for="k">API Key<span class="kv"><input id="k" type="password" autocomplete="current-password" spellcheck="false" autofocus><button type="button" id="ks" aria-pressed="false">${X('显示')}</button></span></label>
<label class="ck" id="u-rk"><input id="kr" type="checkbox"${store.get('wr-key', '') ? ' checked' : ''}>${X('记住 Key')}</label>
${has() ? '' : `<label class="ck"><input id="nw" type="checkbox" checked>${X('不列网文')}</label>`}
<p class="sub" id="u-kn"></p>
<button class="go">${X('开始取')}</button><p class="er" id="er" role="alert"></p></div>
<p id="pm" aria-live="polite"></p><ol class="stp" id="st"></ol>
<label class="ag" id="u-gp" for="ag">${X('自动继续')}<select id="ag">${[2, 4, 8, 0].map((h) => `<option value="${h}">${h ? X('每几小时', { n: h }) : X('不自动')}</option>`).join('')}</select></label>
<div class="ulog" id="u-lg" hidden></div><p class="er" id="u-le" role="alert"></p>
<button type="button" id="kx">${X('清除数据')}</button></form>`;
    btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 6.4M20 4.5V11h-6.5"/></svg><span>${X('更新标题')}</span>`;
    btn.title = btn.ariaLabel = txt('更新标题');
    q('ag').value = gap();
    q('ag').onchange = (e) => {
      store.set('wr-gap', +e.target.value);
      if (run.at && !s.running) plan();
      paint();
    };
    q('u-kg').onclick = async () => {
      const r = await begin();
      q('u-ge').textContent = r.ok ? '' : say(r.error || ['错：没开始']);
      if (r.error?.[0] === '错：没有 Key') s.error = r.error;
      paint();
    };
    q('u-sw').onclick = () => {
      swap = !swap;
      q('k').value = q('er').textContent = '';
      paint();
      if (swap) q('k').focus();
    };
    q('u-fq').onchange = q('u-tm').onchange = async () => {
      if (!q('u-tm').value) return;
      const r = await post('api/auto', { every: +q('u-fq').value, time: q('u-tm').value });
      q('u-ge').textContent = r.ok ? '' : say(r.error || ['错：没保存']);
      s = await api('api/status').catch(() => s);
      s.running ? poll() : paint();
    };
    q('kr').onchange = (e) => store.set('wr-key', e.target.checked ? key : '');
    q('ks').onclick = () => {
      const show = q('k').type === 'password';
      q('k').type = show ? 'text' : 'password';
      q('ks').setAttribute('aria-pressed', show);
      q('ks').textContent = txt(show ? '隐藏' : '显示');
    };
    q('kc').onclick = () => {
      if (has()) return d.close();
      // no page to show yet, so the language switch lives here
      LANG = en() ? 'zh' : 'en';
      D.documentElement.lang = LANGS[LANG][0];
      post('api/set', { ...window.SET, lang: LANG });
      draw();
    };
    q('kx').onclick = async () => {
      if (!confirm(txt('清除数据确认'))) return;
      await web.clear();
      location.reload();
    };
    d.querySelector('form').onsubmit = async (e) => {
      e.preventDefault();
      q('er').textContent = '';
      swap = !!swap;
      key = q('k').value.trim() || key;
      q('k').value = '';
      const r = await begin(q('nw') ? q('nw').checked : null);
      if (r.ok && s.auto) return (key = ''); // the program has it now
      if (r.ok) return store.set('wr-key', q('kr').checked ? key : '');
      key = s.auto ? '' : store.get('wr-key', '');
      paint();
      q('er').textContent = say(r.error || ['错：没开始']);
    };
    story();
  };
  bar.className = 'rb';
  bar.innerHTML = '<p role="status"></p><span></span><button type="button"></button><button type="button">×</button>';
  const open = () => {
    d.showModal();
    story();
  };
  btn.onclick = bar.children[2].onclick = open;
  bar.children[3].onclick = () => {
    if (s.running) quiet = true;
    else {
      run.hide = 1;
      store.set('wr-run', run);
    }
    paint();
  };
  // “导出网页” in the save window; app.js draws the button and passes it on, with the line below it
  const tool = async () => window.Export || script('export.js');
  let net; // where the friends' page is online: only with a program around weread.py that can put it there
  window.onFriend = async () => {
    try {
      await tool();
      const at = !web && (await api('api/status')).link;
      net = at && {
        at,
        off: async () => {
          const r = await fetch('api/share', { method: 'POST' }).catch(() => ({}));
          if (r.ok) net.at = {};
          return r.ok;
        },
      };
      Export.friend(onExport, net);
    } catch (e) {
      console.error(e);
    }
  };
  // guest: what friends may see, made by Export.friend; otherwise pages: those to put into the reader's own file
  window.onExport = async (b, p, guest, online, pages) => {
    b.disabled = true;
    try {
      await tool();
      const [file, bare] = await Export.page(
          (n, all) => (p.textContent = txt('正在放封面', { 第几: n, 张数: all })),
          guest || Export.only({ WR, SHELF, YEARS, META, SET: Mine.S }, pages, new Set(Mine.notes().map((n) => `${n.i} ${n.k} ${n.x}`))),
          !!guest,
        ),
        a = D.createElement('a'),
        size = Math.ceil(file.size / 1e6);
      if (online) {
        p.textContent = txt('正在上传');
        const r = await fetch('api/share', { method: 'POST', body: file });
        if (!r.ok) throw Error('share');
        net.at = await r.json();
        p.textContent = lines(txt('链接好了'), bare && of('几本没封面', bare));
        return (b.disabled = false);
      }
      // a program around weread.py may have a folder for it; otherwise it is a download like any other
      const kept =
        guest &&
        !web &&
        (await fetch('api/friend', { method: 'POST', body: file }).then(
          (r) => r.ok && r.json(),
          () => null,
        ));
      if (kept) {
        p.textContent = lines(txt('给朋友存好了', { 大小: size, 位置: kept.at }), bare && of('几本没封面', bare));
        return (b.disabled = false);
      }
      a.href = URL.createObjectURL(file);
      a.download = `reading-${guest ? 'for-friends-' : ''}${new Date().toLocaleDateString('sv')}.html`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
      p.textContent = lines(txt('导出好了', { 大小: size }), bare && of('几本没封面', bare));
    } catch (e) {
      console.error(e);
      p.textContent = txt(online ? '没传上去' : '没导出');
    }
    b.disabled = false;
  };
  const attach = () => {
    if (!has()) return;
    D.querySelector('.acts').prepend(btn);
    // no room in the header on a phone, so the button is also in Settings there
    D.getElementById('su').append(Object.assign(D.createElement('button'), { textContent: txt('更新标题'), onclick: open }));
  };
  D.body.append(bar, d);
  if (!run.left && !run.error) run.hide = 1; // nothing left to tell
  draw();
  attach();
  D.addEventListener('words', () => {
    draw();
    attach();
  });
  d.addEventListener('close', () => {
    swap = false;
    q('k').value = '';
    paint();
  });
  d.addEventListener('click', (e) => e.target === d && has() && d.close());
  d.addEventListener('cancel', (e) => has() || e.preventDefault());
  if (!has()) {
    D.documentElement.lang = LANGS[LANG][0];
    D.title = txt('网页标题');
    D.querySelector('header.top').hidden = D.getElementById('p-year').hidden = true;
    open();
  }
  // Editing the words on the page: only on the maintainer's computer (copy/.editor exists)
  const editor = async () => {
    const all = await api('api/text'),
      w = D.createElement('dialog'),
      f = D.createElement('form'),
      el = (tag, o, ...kids) => {
        const x = Object.assign(D.createElement(tag), o);
        x.append(...kids);
        return x;
      };
    f.className = 'set txt';
    f.append(
      el('h2', { textContent: `${txt('改文案')} (${LANGS[LANG][1]})` }),
      el('p', { className: 'sub', textContent: txt('改文案说明') }),
    );
    let group = '';
    all[LANG].forEach(([g, k, ph, v]) => {
      if (g !== group) f.append(el('h3', { textContent: (group = g) }));
      f.append(
        el(
          'label',
          {},
          k,
          ph ? el('small', { textContent: txt('可用', { 内容: ph }) }) : '',
          el('textarea', { name: k, value: v, rows: v.length > 38 ? 2 : 1 }),
        ),
      );
    });
    const er = el('p', { className: 'er' });
    er.setAttribute('role', 'alert');
    f.append(
      el(
        'div',
        { className: 'bar2' },
        er,
        el('button', { className: 'go', textContent: txt('保存') }),
        el('button', { type: 'button', textContent: txt('不改了'), onclick: () => w.close() }),
      ),
    );
    w.append(f);
    w.addEventListener('close', () => w.remove());
    D.body.append(w);
    f.onsubmit = async (e) => {
      e.preventDefault();
      const x = await post('api/text', { lang: LANG, rows: Object.fromEntries(new FormData(f)) });
      if (x.ok) location.reload();
      else er.textContent = say(x.error || ['错：没保存']);
    };
    w.showModal();
  };
  const addEditor = () =>
    D.getElementById('sx')?.append(Object.assign(D.createElement('button'), { textContent: txt('改文案'), onclick: editor }));
  api('api/status')
    .then((r) => {
      s = r;
      seen = s.rev;
      if (s.auto) key = ''; // the Keychain has it; one this browser remembers from before must not replace that
      if (s.edit) {
        addEditor();
        D.addEventListener('words', addEditor);
      }
      if (s.running) poll();
      else if (s.at > (run.at || 0)) note(); // a round that ended while no page was open
      story();
    })
    .catch(() => {});
}
