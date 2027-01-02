// Checks for the hosted version. test_weread.py runs this with a folder of demo data: node web/test.mjs <folder>
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import worker, { page } from './worker.js';

const read = (f) => fs.readFileSync(f, 'utf8'),
  site = new URL('../site/', import.meta.url),
  dir = process.argv[2];

// Old browsers get the style sheet in older words: nothing they don't know may be left over
{
  const e = { textContent: read(new URL('style.css', site)) },
    nope = { CSS: { supports: () => false }, HTMLElement: class {}, addEventListener() {}, document: { querySelectorAll: () => [e], querySelector() {} } };
  new Function(...Object.keys(nope), read(new URL('words.js', site)).split('// Words, dates and units.')[0])(...Object.values(nope));
  assert(e.textContent.includes('var(--lt, ') && !/light-dark\(|:popover-open/.test(e.textContent), 'style sheet for old browsers');
}

// Every script parses
for (const f of fs.readdirSync(site)) if (f.endsWith('.js')) new vm.Script(read(new URL(f, site)), { filename: f });

// Same page data as weread.py
const run = (...src) => {
  const c = vm.createContext({});
  vm.runInContext('globalThis.window = globalThis', c);
  for (const s of src) vm.runInContext(s, c);
  return c;
};
const json = (f) => JSON.parse(read(`${dir}/${f}`));
const one = Object.fromEntries(fs.readdirSync(`${dir}/books`).map((f) => [f.slice(0, -5), json('books/' + f)]));
const c = run(read(new URL('places.js', site)), read(new URL('build.js', site)));
c.raw = { shelf: json('shelf.json'), notebooks: json('notebooks.json').books, years: json('years.json'), one };
c.authors = read(new URL('authors.txt', site));
c.english = read(new URL('names.txt', site));
const mine = JSON.parse(
  vm.runInContext(
    'JSON.stringify(Build.build(raw, Build.library(authors), Object.values(PLACES).map((v) => v.slice(3)), Build.english(english)))',
    c,
  ),
);
const theirs = run(read(`${dir}/data.js`));
for (const k of ['WR', 'SHELF', 'YEARS', 'META']) assert.deepEqual(mine[k], JSON.parse(JSON.stringify(theirs[k])), k);
assert(Object.values(mine.WR).every((y) => y.fin.length));

// An exported page carries the replies without the account they came from, and they still build the same page
const X = run(read(new URL('export.js', site)));
const me = { userVid: 4711, name: 'Reader', avatar: 'https://example.com/4711.png' };
const told = structuredClone(c.raw);
const [some] = Object.values(told.one).filter((o) => o.thoughts?.data.reviews?.length);
Object.assign(some.thoughts.data.reviews[0].review, { author: me, userVid: 4711, reviewId: '4711_abc' });
X.raw = told;
const slim = vm.runInContext('Export.slim(raw)', X);
assert(some && !/4711|"Reader"/.test(slim));
c.raw = JSON.parse(slim);
assert.deepEqual(
  JSON.parse(
    vm.runInContext(
      'JSON.stringify(Build.build(raw, Build.library(authors), Object.values(PLACES).map((v) => v.slice(3)), Build.english(english)))',
      c,
    ),
  ),
  mine,
);

// A page for friends holds only what was ticked, and does not say which books were read privately
const F = run(read(new URL('places.js', site)), read(new URL('who.js', site)), read(new URL('export.js', site)));
const bk = (i, o) => ({ i, t: 'title-' + i, a: 'author-' + i, hl: ['line-0-' + i, 'line-1-' + i], hd: ['2026-01-01', '2026-01-02'], th: [{ q: '', c: 'thought-' + i, d: '' }], ...o });
const lib = [bk('open'), bk('yes', { sec: 1 }), bk('no', { sec: 1 }), bk('novel', { web: 1 }), bk('audio', { au: 1 }), bk('hidden'), bk('CB_mine')];
Object.assign(F, {
  WR: { 2026: { year: 2026, hours: 9, fin: lib.slice(0, 3), road: lib.slice(3), cats: [['secret-category', 1, 1, 0]] } },
  SHELF: lib.map(({ hl, hd, th, ...b }) => b),
  YEARS: [],
  META: { asOf: '2026-12-30', hide: ['hidden'] },
  Mine: { S: { fin: 90, nm: { no: 'name-no' }, nw: {}, own: { 'author-no': 1 }, wiki: {}, hid: { hidden: 1 } }, placed: (b) => b, shown: (b) => b.i !== 'hidden' },
});
const pared = vm.runInContext("JSON.stringify(Export.pare(new Set(['yes']), new Set(['open h 1', 'no h 0'])))", F),
  P = JSON.parse(pared);
assert.deepEqual(P.SHELF.map((b) => b.i), ['open', 'yes']); // prettier-ignore
assert.deepEqual([P.WR[2026].fin.map((b) => b.i), P.WR[2026].road, P.WR[2026].hours], [['open', 'yes'], [], 9]);
assert.deepEqual([P.WR[2026].fin[0].hl, P.WR[2026].fin[0].hd], [['line-1-open'], ['2026-01-02']]);
assert(!/-no|novel|audio-|hidden|mine|secret|thought|line-0|"sec"/.test(pared), pared);

// A file with only some of the pages holds nothing that only the others would show
const day = [['2026-01-01', 5]];
F.data = {
  WR: { 2026: { year: 2026, hours: 9, months: [9], days: day, readDays: 1, cats: [1], fin: [bk('one', { pg: 95, ds: [3], dm: [7] })], road: [bk('near', { pg: 92 }), bk('half', { pg: 40 })] } },
  SHELF: ['one', 'near', 'half', 'unread'].map((i) => ({ i, t: 'title-' + i, a: 'author-' + i })),
  YEARS: [{ y: 2026, h: 9, d: 1 }],
  META: { asOf: '2026-12-30', hide: ['half', 'one'] },
  SET: { fin: 90, own: { 'author-one': 1, 'author-unread': 1 }, nm: { unread: 'name', '@author-near': 'name' }, hid: { unread: 1 } },
};
const only = (...p) => vm.runInContext(`JSON.stringify(Export.only(data, ${JSON.stringify(p)}, new Set(['one h 1'])))`, F);
const has = (s, ...yes) => ['unread', 'half', 'line-0', 'thought', 'readDays', '"ds"', '"dm"', '"h":9'].forEach((x) => assert.equal(s.includes(x), yes.includes(x), x + ' ' + s));
assert.deepEqual(JSON.parse(only('year', 'years', 'notes', 'shelf')), JSON.parse(vm.runInContext('JSON.stringify(data)', F)));
has(only('year'), 'half', 'readDays', '"ds"', '"dm"', '"h":9');
has(only('years'), '"h":9');
has(only('notes'), 'line-0', 'thought');
has(only('shelf'), 'unread', 'half');
has(only('year', 'shelf'), 'unread', 'half', 'readDays', '"ds"', '"dm"', '"h":9');
assert(only('year').includes('line-1-one') && !only('years', 'shelf').includes('line-1'));
assert.deepEqual(JSON.parse(only('years')).WR[2026].road.map((b) => b.i), ['near']); // prettier-ignore

// Authors looked up on Wikidata: which person of that name, and where they are from
const W = run(read(new URL('places.js', site)), read(new URL('who.js', site)));
const row = (n, k, w, c, b, r = '', a = '') =>
  Object.fromEntries(Object.entries({ n, k, w, c, b, r, a }).map(([i, v]) => [i, { value: String(v) }]));
W.rows = [
  row('林白', 89, true, 'US', 'US'), // Charles Lindbergh has the same Chinese name as the novelist
  row('林白', 7, true, 'CN', 'CN', 'CN-GX'),
  row('J·K·罗琳', 150, true, 'GB', 'GB'),
  row('J·K·罗琳', 3, false, 'FR', 'FR'),
  row('杜甫', 90, true, '', 'CN', 'CN-HA', 'CN-HB'),
  row('白先勇', 20, true, 'TW US', 'CN', 'CN-GX'),
  row('杨牧', 9, true, 'TW', 'TW'),
  row('卡尔维诺', 99, true, 'IT', 'CU'),
  row('某人', 1, true, '', ''),
];
assert.deepEqual(JSON.parse(vm.runInContext('JSON.stringify(Who.read(rows))', W)), {
  林白: ['中国', '广西'],
  'J·K·罗琳': ['英国', ''],
  杜甫: ['中国', '河南'],
  白先勇: ['中国', '广西'],
  杨牧: ['中国', '台湾'],
  卡尔维诺: ['意大利', ''],
});
assert.equal(vm.runInContext("Who.key('J.K. 罗琳, 某人')", W), 'J·K·罗琳');

// English titles: another author's book of the same name does not count, nor does a label that is not English
const book = (n, k, e, a) => ({ n: { value: n }, k: { value: String(k) }, e: { value: e }, a: { value: a } });
W.rows = [
  book('家', 40, 'Home', '托妮·莫里森|Toni Morrison'),
  book('家', 9, 'Family', '巴金|Ba Jin'),
  book('镜花缘', 5, '镜花缘', '李汝珍'),
  book('三体', 50, 'The Three-Body Problem', 'Liu Cixin'),
];
W.books = [
  { i: '1', t: '家', a: '巴金' },
  { i: '2', t: '镜花缘', a: '李汝珍' },
  { i: '3', t: '三体（2）', a: '刘慈欣', ae: 'Liu Cixin' },
  { i: '4', t: '家', a: '另一个人' },
];
assert.deepEqual(JSON.parse(vm.runInContext('JSON.stringify(Who.readBooks(rows, books))', W)), {
  1: 'Family',
  3: 'The Three-Body Problem 2',
});

// The page loses the local data file and gains the hosted start-up
const html = page(read(new URL('index.html', site)));
assert(
  !/data\.js|"app\.js"|onload=/.test(html) && html.includes('<script src="build.js"></script><script src="web.js"></script>\n</body>'),
);

// The forwarder
const sent = [];
globalThis.fetch = async (u, o) => (
  sent.push([u, o]),
  new Response('{"ok":1}', { status: 200, headers: { 'Content-Type': 'image/jpeg', 'Set-Cookie': 'x=1' } })
);
const S = 'https://atlas.example',
  KEY = 'Bearer wrk-test-000000';
const ask = (body, h = {}, method = 'POST') =>
  worker.fetch(
    new Request(S + '/api/weread', {
      method,
      headers: { Origin: S, Authorization: KEY, ...h },
      body: method === 'POST' ? body : undefined,
    }),
    {},
  );
const call = (o) => JSON.stringify(o);
assert.equal((await ask(call({ api_name: '/shelf/sync' }), { Origin: 'https://evil.example' })).status, 400);
assert.equal((await ask(call({ api_name: '/shelf/sync' }), { Authorization: 'Bearer a b' })).status, 400);
for (const bad of ['{', 'null', '[]', call({ api_name: '/book/delete' }), call({ api_name: 'constructor' })])
  assert.equal((await ask(bad)).status, 400, bad);
assert.equal((await ask('x'.repeat(2000))).status, 413);
assert.equal((await ask('', {}, 'GET')).status, 405);
assert.equal(sent.length, 0, 'nothing refused reaches WeRead');
const r = await ask(call({ api_name: '/book/info', bookId: '1', evil: 'x', skill_version: '9' }));
assert.equal(r.status, 200);
assert.equal(r.headers.get('Cache-Control'), 'no-store');
assert.equal(r.headers.get('Set-Cookie'), null);
assert.equal(sent[0][0], 'https://i.weread.qq.com/api/agent/gateway');
assert.deepEqual(JSON.parse(sent[0][1].body), { api_name: '/book/info', skill_version: '1.0.7', bookId: '1' });
assert.deepEqual(sent[0][1].headers, { Authorization: KEY, 'Content-Type': 'application/json' });
const pic = async (u) => (await worker.fetch(new Request(`${S}/cover?url=${encodeURIComponent(u)}`), {})).status;
const JPEG = new Uint8Array([255, 216, 255, 224, 0]);
globalThis.fetch = async (u, o) => (sent.push([u, o]), new Response(JPEG));
assert.equal(await pic('https://cdn.weread.qq.com/a.jpg'), 200);
for (const u of [
  'http://cdn.weread.qq.com/a',
  'https://evil.example/a',
  'https://cdn.weread.qq.com.evil.example/',
  'https://cdn.weread.qq.com:8443/',
  'https://x-1.file.myqcloud.com/',
  'x',
])
  assert.equal(await pic(u), 400, u);
assert.equal(sent.length, 2);
globalThis.fetch = async (u) =>
  u.includes('res.weread') ? new Response(null, { status: 302, headers: { Location: u.split('#')[1] } }) : new Response(JPEG);
assert.equal(await pic('https://res.weread.qq.com/a#https://wrco-1.sh.gfp.tencent-cloud.com/b'), 200);
assert.equal(await pic('https://res.weread.qq.com/a#https://evil.example/b'), 404);
globalThis.fetch = async () => new Response('<svg onload=alert(1)>', { headers: { 'Content-Type': 'image/svg+xml' } });
assert.equal(await pic('https://cdn.weread.qq.com/a.svg'), 404);
console.log('hosted version ok');
