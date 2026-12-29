// The panel for pasting a key, and the bar that says how far fetching has got. On the reader's own computer weread.py
// adds it and answers api/*; in the hosted version web.js loads it and answers in its place (window.API).
// The key stays in this page's memory, so that the next round can start by itself, and is gone once the page is closed,
// unless the reader ticks “remember”: then this browser keeps it as wr-key until it is unticked, refused or cleared.
{
  const E = (t) => t.replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';'),
    X = (k, o) => E(txt(k, o));
  const D = document,
    d = D.createElement('dialog'),
    btn = D.createElement('button'),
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
    run = store.get('wr-run', {});
  const gap = () => store.get('wr-gap', 2), // hours between rounds, 0 = not by itself
    step = (k, year) => txt(`步骤 ${k + 1}`, { 年: year || new Date().getFullYear() }),
    clock = (t) => {
      const day = (x) => new Date(x).toLocaleDateString('sv');
      return (day(t) === day(Date.now()) ? '' : md(day(t)) + ' ') + new Date(t).toTimeString().slice(0, 5);
    };
  const plan = () => {
    const wait = Math.max(gap(), run.error?.[0] === '错：太频繁' ? 3 : 0); // after a refusal, three hours have been enough
    run.next = key && gap() && (run.left || run.error) ? run.at + wait * 36e5 : 0;
    store.set('wr-run', run);
  };
  const note = () => {
    if (s.error?.[0] === '错：Key') store.set('wr-key', (key = ''));
    const steps = s.steps.length ? s.steps : run.steps || []; // refused before it got as far as counting
    run = { at: s.at, year: s.year || run.year, steps, left: steps.reduce((n, x) => n + (x ? x[1] - x[0] : 0), 0), error: s.error };
    plan();
  };
  // Where things stand, in one or two sentences
  const news = () =>
    lines(
      run.error && say(run.error),
      run.left ? txt('还剩', { 项数: run.left, 轮数: Math.ceil(run.left / 55) }) : run.at && !run.error && txt('都取齐了'),
      run.next && key
        ? txt('自动继续时间', { 时间: clock(run.next) })
        : !!run.left && !key && txt('填 Key 接着取', { 时间: clock(run.at) }),
    );
  const paint = () => {
    const r = s.running ? s : run,
      now = s.running && s.steps?.[s.step],
      put = (e, v) => e.textContent === v || (e.textContent = v); // screen readers hear only what changed
    bar.hidden = !has() || d.open || !(s.running ? !quiet : run.at && !run.hide);
    D.body.classList.toggle('rbar', !bar.hidden);
    put(bar.children[0], s.running ? txt('正在取', { 内容: step(s.step, s.year) }) : news());
    put(bar.children[1], now ? now.join(' / ') : '');
    put(bar.children[2], txt('详情'));
    bar.children[3].setAttribute('aria-label', txt('关闭'));
    bar.style.setProperty('--p', now?.[1] ? now[0] / now[1] : 0);
    q('kf').hidden = !!s.running;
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
    put(q('pm'), s.running ? lines(txt(s.msg), s.title && quoted(s.title)) : run.at ? news() : txt('取数顺序'));
    q('pm').className = !s.running && run.error ? 'er' : '';
  };
  // New data goes onto the page without a reload, unless the reader is in the middle of something
  const free = () =>
      !has() ||
      (![...D.querySelectorAll('dialog[open]')].some((x) => x !== d) &&
        !Atlas.busy() &&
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
    paint();
  };
  const begin = async (noweb) => {
    const r = await post('api/start', { key, noweb });
    if (r.ok) {
      quiet = false;
      run.next = gap() ? Date.now() + gap() * 36e5 : 0; // if the page is closed or refreshed halfway, a remembered key does not start again at once
      store.set('wr-run', run);
      s = { running: true, step: 0, msg: '正在取书架', steps: run.steps, year: run.year };
      paint();
      poll();
    }
    return r;
  };
  setInterval(() => {
    const { next } = store.get('wr-run', {}); // read again: another tab may have done a round since
    if (key && !s.running && gap() && next && Date.now() >= next) begin();
  }, 2e4);
  const draw = () => {
    d.innerHTML = `<form class="set"><div class="hd"><h2>${X(has() ? '更新标题' : '第一次标题')}</h2><button type="button" id="kc"></button></div>
<div id="kf"><ol><li>${X('第一步').replace('{链接}', `<a href="https://weread.qq.com/r/weread-skills" target="_blank" rel="noopener">${X('链接文字')}</a>`)}</li><li>${X('第二步')}</li></ol>
<label for="k">API Key<span class="kv"><input id="k" type="password" autocomplete="current-password" spellcheck="false" autofocus><button type="button" id="ks" aria-pressed="false">${X('显示')}</button></span></label>
<label class="ck"><input id="kr" type="checkbox"${store.get('wr-key', '') ? ' checked' : ''}>${X('记住 Key')}</label>
${has() ? '' : `<label class="ck"><input id="nw" type="checkbox" checked>${X('不列网文')}</label>`}
<p class="sub">${X(web ? '填 Key 说明网页版' : '填 Key 说明')}</p>
<button class="go">${X('开始取')}</button><p class="er" id="er" role="alert"></p></div>
<p id="pm" aria-live="polite"></p><ol class="stp" id="st"></ol>
<label class="ag" for="ag">${X('自动继续')}<select id="ag">${[2, 4, 8, 0].map((h) => `<option value="${h}">${h ? X('每几小时', { n: h }) : X('不自动')}</option>`).join('')}</select></label>
<button type="button" id="kx">${X('清除数据')}</button></form>`;
    btn.textContent = txt('更新标题');
    q('ag').value = gap();
    q('ag').onchange = (e) => {
      store.set('wr-gap', +e.target.value);
      if (run.at && !s.running) plan();
      paint();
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
      key = q('k').value.trim() || key;
      q('k').value = '';
      const r = await begin(q('nw') ? q('nw').checked : null);
      if (r.ok) return store.set('wr-key', q('kr').checked ? key : '');
      key = store.get('wr-key', '');
      paint();
      q('er').textContent = say(r.error || ['错：没开始']);
    };
    paint();
  };
  bar.className = 'rb';
  bar.innerHTML = '<p role="status"></p><span></span><button type="button"></button><button type="button">×</button>';
  const open = () => {
    d.showModal();
    paint();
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
  window.onExport = async (b, p) => {
    b.disabled = true;
    try {
      if (!window.Export) await script('export.js');
      const [file, bare] = await Export.page((n, all) => (p.textContent = txt('正在放封面', { 第几: n, 张数: all }))),
        a = D.createElement('a');
      a.href = URL.createObjectURL(file);
      a.download = `reading-${new Date().toLocaleDateString('sv')}.html`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
      p.textContent = lines(txt('导出好了', { 大小: Math.ceil(file.size / 1e6) }), bare && of('几本没封面', bare));
    } catch (e) {
      console.error(e);
      p.textContent = txt('没导出');
    }
    b.disabled = false;
  };
  const attach = () => {
    if (!has()) return;
    D.getElementById('nav').append(btn);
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
  d.addEventListener('close', paint);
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
      if (s.edit) {
        addEditor();
        D.addEventListener('words', addEditor);
      }
      if (s.running) poll();
      else if (s.at > (run.at || 0)) note(); // a round that ended while no page was open
      paint();
    })
    .catch(() => {});
}
