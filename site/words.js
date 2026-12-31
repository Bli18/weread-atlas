// Browsers from before mid-2024, such as iPhones below iOS 17.5 and several made in China, don't know light-dark(), and older ones no popovers.
// They get the same style sheet in older words: --lt is empty in the dark, --dk in the light, and .pop marks an open popover
const POP = 'popover' in HTMLElement.prototype ? ':popover-open' : '.pop';
if (!CSS.supports('color', 'light-dark(#000, #fff)')) {
  const say = (l) => (l ? '--lt: initial; --dk: ;' : '--lt: ; --dk: initial;');
  const old = (s) =>
    `:root { ${say(1)} } @media (prefers-color-scheme: dark) { :root { ${say(0)} } }` +
    (POP === '.pop' ? '[popover] { position: absolute; z-index: 70 } [popover]:not(.pop) { display: none !important }' : '') +
    s
      .replace(/light-dark\(\s*((?:[^(),]|\([^()]*\))+),\s*((?:[^(),]|\([^()]*\))+)\)/g, 'var(--lt, $1) var(--dk, $2)')
      .replace(/color-scheme: (light|dark);/g, (m, k) => m + say(k === 'light'))
      .replaceAll(':popover-open', POP);
  const own = [...document.querySelectorAll('style')].find((e) => e.textContent.includes('light-dark(')), // a page saved as one file
    link = document.querySelector('link[href$="style.css"]:not([media])');
  if (own) own.textContent = old(own.textContent);
  else if (link)
    fetch(link.href)
      .then((r) => r.text())
      .then((s) => link.after(Object.assign(document.createElement('style'), { textContent: old(s) })));
}
if (POP === '.pop') {
  const set = (e, on) => {
    if (e.matches(POP) === on) return;
    const tell = (t) => e.dispatchEvent(Object.assign(new Event(t), { newState: on ? 'open' : 'closed' }));
    tell('beforetoggle');
    e.classList.toggle('pop', on);
    // the page gives places counted from its top left corner, but here they count from the section around it
    const r = e.getBoundingClientRect(),
      [x, y] = [parseFloat(e.style.left), parseFloat(e.style.top)];
    if (on && y) e.style.top = 2 * y - scrollY - r.top + 'px';
    if (on && x) e.style.left = 2 * x - scrollX - r.left + 'px';
    tell('toggle');
  };
  const shut = (but) => document.querySelectorAll(POP).forEach((e) => but?.(e) || set(e, false));
  HTMLElement.prototype.hidePopover = function () {
    set(this, false);
  };
  addEventListener(
    'click',
    (e) => {
      const to = document.getElementById(e.target.closest('[popovertarget]')?.getAttribute('popovertarget'));
      shut((p) => p === to || p.contains(e.target));
      if (to) set(to, !to.matches(POP));
    },
    true,
  );
  addEventListener('keydown', (e) => e.key === 'Escape' && shut());
}

// Words, dates and units. Every sentence comes from copy/zh.txt and copy/en.txt (built into text.js).
// Keys are the Chinese phrases, gettext style; a key with no entry is shown as it is.
// A page saved as one file (export.js) brings the reader's choices in SAVED. All files on a computer share one localStorage, so it keeps its own names there
const store = {
  get: (k, d) => {
    let v;
    try {
      v = JSON.parse(localStorage.getItem((window.SAVED?.at || '') + k));
    } catch {}
    return v ?? window.SAVED?.[k] ?? d;
  },
  set: (k, v) => {
    try {
      localStorage.setItem((window.SAVED?.at || '') + k, JSON.stringify(v));
    } catch {}
  },
};
const LANGS = { zh: ['zh-CN', '中文'], en: ['en', 'English'] };
const pickLang = (v) => (LANGS[v] ? v : navigator.languages.some((l) => l.startsWith('zh')) ? 'zh' : 'en');
let LANG = pickLang((window.SET || store.get('wr-set', {})).lang);
const en = () => LANG === 'en';
// {n} is replaced by a value; {n|book|books} by the value and the right plural
const txt = (k, o = {}) =>
  String(window.TEXT?.[LANG]?.[k] ?? (en() ? PLACE_EN[k] : null) ?? window.TEXT?.zh?.[k] ?? k).replace(
    /\{([^}|]+)(?:\|([^}|]*)\|([^}]*))?\}/g,
    (m, n, one, many) => (many == null ? (o[n] ?? m) : `${o[n]} ${String(o[n]) === '1' ? one : many}`),
  );
const of = (k, n) => txt(k, { n }); // of('几本', 3) → 3 本 / 3 books
const unit = (k, n) => of(k, n).replace(String(n), '').trim();
const listed = (a) => a.join(en() ? ', ' : '、');
const comma = (...a) => a.filter(Boolean).join(en() ? ', ' : '，');
const lines = (...a) => a.filter(Boolean).join(en() ? ' ' : ''); // sentences in a row
const short = (s) => ([...s].length <= 90 ? s : [...s].slice(0, 89).join('') + '…'); // a passage where there is little room
const quoted = (t) => (en() ? `“${t}”` : `《${t}》`);
const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const month = (m) => (en() ? MONTHS[m - 1] : m + ' 月');
// dates are 'YYYY-MM-DD' strings
const md = (d) => (!d ? '' : en() ? `${MONTHS[d.slice(5, 7) - 1]} ${+d.slice(8)}` : `${+d.slice(5, 7)} 月 ${+d.slice(8)} 日`);
const full = (d) => (!d ? '' : en() ? `${md(d)}, ${d.slice(0, 4)}` : `${d.slice(0, 4)} 年 ${md(d)}`);
const hm = (m) => {
  const h = Math.floor(m / 60),
    r = m % 60;
  return [h && of('几小时', h), (r || !h) && of('几分钟', r)].filter(Boolean).join(' ');
};
