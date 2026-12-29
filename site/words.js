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
const quoted = (t) => (en() ? `“${t}”` : `《${t}》`);
const count = (name, n) => (en() ? `${name} (${n})` : `${name}（${n}）`);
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
