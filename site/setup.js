// The panel for pasting a key and updating. weread.py only adds it when the page runs on the reader's own computer.
// The key goes to that local program and nowhere else, and is not stored.
{
  const X = (k, o) => txt(k, o).replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const D = document,
    d = D.createElement('dialog'),
    btn = D.createElement('button'),
    has = window.WR && Object.keys(WR).length;
  const q = (i) => d.querySelector('#' + i),
    api = (u, o) => fetch(u, o).then(async (r) => ({ ok: r.ok, ...(await r.json().catch(() => ({}))) })),
    post = (u, o) =>
      api(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) }).catch(() => ({
        error: ['错：连不上'],
      })),
    say = (m) => (m ? txt(...m) : ''); // messages arrive as [key, values]
  let busyNow = false,
    note = null;
  const busy = (on) => {
    busyNow = on;
    d.querySelector('.go').disabled = on;
    q('pg').hidden = !on;
  };
  const poll = async () => {
    let s;
    try {
      s = await api('api/status');
    } catch {
      busy(false);
      q('er').textContent = txt('错：连不上');
      return;
    }
    if (s.running) {
      busy(true);
      if (s.total) {
        q('pb').max = s.total;
        q('pb').value = s.done;
      } else q('pb').removeAttribute('value');
      q('pm').textContent = lines(txt(s.msg), s.title && quoted(s.title), s.total && `${s.done} / ${s.total}`);
      setTimeout(poll, 1500);
      return;
    }
    busy(false);
    const m = s.error || (s.left ? ['还剩', { 项数: s.left }] : null);
    if (m)
      try {
        sessionStorage.setItem('wr-msg', JSON.stringify(m));
      } catch {}
    if ((await fetch('data.js').then((r) => r.text())).length > 50) location.reload();
    else q('er').textContent = say(s.error);
  };
  const draw = () => {
    d.innerHTML = `<form class="set"><h2>${X(has ? '更新标题' : '第一次标题')}</h2>
<ol><li>${X('第一步').replace('{链接}', `<a href="https://weread.qq.com/r/weread-skills" target="_blank" rel="noopener">${X('链接文字')}</a>`)}</li><li>${X('第二步')}</li></ol>
<label for="k">API Key<span class="kv"><input id="k" type="password" autocomplete="current-password" spellcheck="false" required><button type="button" id="ks" aria-pressed="false">${X('显示')}</button></span></label>
${has ? '' : `<label class="ck"><input id="nw" type="checkbox" checked>${X('不列网文')}</label>`}
<p class="sub" style="margin:0">${X('填 Key 说明')}</p>
<button class="go">${X('开始取')}</button><div id="pg" aria-live="polite" hidden><progress id="pb"></progress><p id="pm"></p></div><p class="er" id="er" role="alert"></p>
<button type="button" id="kc">${has ? X('先不更新') : en() ? '中文' : 'English'}</button></form>`;
    btn.textContent = txt('更新标题');
    if (note) {
      q('er').textContent = say(note);
      if (note[0] === '还剩') q('er').style.color = 'inherit';
    }
    if (busyNow) busy(true);
    q('ks').onclick = () => {
      const s = q('k').type === 'password';
      q('k').type = s ? 'text' : 'password';
      q('ks').setAttribute('aria-pressed', s);
      q('ks').textContent = txt(s ? '隐藏' : '显示');
    };
    q('kc').onclick = async () => {
      if (has) return d.close();
      // no page to show yet, so the language switch lives here
      LANG = en() ? 'zh' : 'en';
      D.documentElement.lang = LANGS[LANG][0];
      post('api/set', { ...window.SET, lang: LANG });
      draw();
    };
    d.querySelector('form').onsubmit = async (e) => {
      e.preventDefault();
      q('er').textContent = '';
      const key = q('k').value.trim();
      q('k').value = '';
      const r = await post('api/start', { key, noweb: has ? null : q('nw').checked });
      if (!r.ok) {
        q('er').textContent = say(r.error || ['错：没开始']);
        return;
      }
      busy(true);
      poll();
    };
  };
  try {
    note = JSON.parse(sessionStorage.getItem('wr-msg'));
    sessionStorage.removeItem('wr-msg');
  } catch {}
  draw();
  D.addEventListener('words', draw);
  D.body.append(d);
  if (has) {
    btn.onclick = () => d.showModal();
    D.getElementById('nav').append(btn);
  } else {
    D.documentElement.lang = LANGS[LANG][0];
    D.title = txt('网页标题');
    D.querySelector('header.top').hidden = D.getElementById('p-year').hidden = true;
    d.addEventListener('cancel', (e) => e.preventDefault());
  }
  if (!has || note) d.showModal();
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
    .then((s) => {
      if (s.edit) {
        addEditor();
        D.addEventListener('words', addEditor);
      }
      if (s.running) {
        d.open || d.showModal();
        poll();
      }
    })
    .catch(() => {});
}
