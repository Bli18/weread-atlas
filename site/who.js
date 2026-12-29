// What the bundled lists (authors.txt, names.txt) do not know is asked on Wikidata: where authors come from, by name,
// and the English names of authors and books, by title and author
window.Who = (() => {
  const first = (a) =>
      a
        .replace(/([\u4e00-\u9fff]) (?=[\u4e00-\u9fff])/g, '$1;')
        .split(/[；;,，、/&]/)[0]
        .trim(),
    // Same as norm() in weread.py
    key = (a) =>
      first(a)
        .replace(/著$/, '')
        .replace(/[·•．.・‧]/g, '·')
        .replace(/\s+/g, '');
  const ISO = Object.fromEntries(Object.values(PLACES).map((v) => [v.slice(0, 2), v.slice(3)]));
  // Codes of Chinese provinces on Wikidata (ISO 3166-2)
  const CN = Object.fromEntries(
    'BJ北京 TJ天津 HE河北 SX山西 NM内蒙古 LN辽宁 JL吉林 HL黑龙江 SH上海 JS江苏 ZJ浙江 AH安徽 FJ福建 JX江西 SD山东 HA河南 HB湖北 HN湖南 GD广东 GX广西 HI海南 CQ重庆 SC四川 GZ贵州 YN云南 XZ西藏 SN陕西 GS甘肃 QH青海 NX宁夏 XJ新疆 TW台湾 HK香港 MO澳门'
      .split(' ')
      .map((v) => [v.slice(0, 2), v.slice(2)]),
  );
  // People who write, or wrote something Wikidata knows. c = citizenship, b = country of birthplace, r = province of birthplace, a = of ancestral home
  const ask = (
    names,
  ) => `SELECT ?n ?p (SAMPLE(?s) AS ?k) (SAMPLE(?en) AS ?e) (SAMPLE(?wr) AS ?w) (GROUP_CONCAT(DISTINCT ?ci) AS ?c) (GROUP_CONCAT(DISTINCT ?bi) AS ?b) (GROUP_CONCAT(DISTINCT ?ri) AS ?r) (GROUP_CONCAT(DISTINCT ?ai) AS ?a) WHERE {
VALUES ?n { ${names} }
?p rdfs:label|skos:altLabel ?n; wdt:P31 wd:Q5; wikibase:sitelinks ?s.
BIND(EXISTS { ?p wdt:P106/wdt:P279* wd:Q36180 } AS ?wr)
FILTER(?wr || EXISTS { ?x wdt:P50 ?p } || EXISTS { ?p wdt:P800 ?y })
OPTIONAL { ?p rdfs:label ?en. FILTER(LANG(?en) = "en") }
OPTIONAL { ?p wdt:P27/wdt:P297 ?ci }
OPTIONAL { ?p wdt:P19/wdt:P17/wdt:P297 ?bi }
OPTIONAL { ?p wdt:P19/wdt:P131*/wdt:P300 ?ri. FILTER(STRSTARTS(?ri, "CN-")) }
OPTIONAL { ?p wdt:P66/wdt:P131*/wdt:P300 ?ai. FILTER(STRSTARTS(?ai, "CN-")) }
} GROUP BY ?n ?p`;
  const list = (x) => (x ? x.value.split(' ').filter(Boolean) : []);
  const place = (x) => {
    const c = list(x.c),
      b = list(x.b),
      p = [...list(x.r), ...list(x.a)].map((v) => CN[v.slice(3)]).find(Boolean),
      own = (c.length ? c : b).filter((v) => /^(CN|TW|HK|MO)$/.test(v));
    if (own.length || (!c.length && !b.length && p)) return ['中国', p || CN[own.find((v) => CN[v])] || ''];
    return [ISO[b.find((v) => c.includes(v)) || c[0] || b[0]] || '', ''];
  };
  // Several people share a name: writers first, then Chinese people for a name without a dot, then the best known
  const pick = (rows) => {
    const best = {};
    for (const x of rows) {
      const k = key(x.n.value),
        score = [x.w?.value === 'true', !k.includes('·') && /CN|TW|HK|MO/.test([...list(x.c), ...list(x.b)].join(' ')), +x.k.value],
        i = best[k] ? score.findIndex((v, j) => v !== best[k].score[j]) : 0;
      if (i >= 0 && (!best[k] || score[i] > best[k].score[i])) best[k] = { score, x };
    }
    return Object.entries(best).map(([k, v]) => [k, v.x]);
  };
  const read = (rows) =>
    Object.fromEntries(
      pick(rows)
        .map(([k, x]) => [k, place(x)])
        .filter(([, v]) => v[0]),
    );
  const tags = (l) =>
      [...new Set(l)]
        .flatMap((n) => (han.test(n) ? ['zh', 'zh-cn', 'zh-hans'] : ['en', 'mul']).map((l) => JSON.stringify(n) + '@' + l))
        .join(' '),
    both = (authors) => tags(authors.flatMap((a) => [first(a), key(a)]));
  const find = async (authors) => read(await run(ask(both(authors))));
  // English names. Two books can share a title, so a book counts only if one of its author's names fits too
  const han = /[\u4e00-\u9fff]/,
    good = (x) => (x && !han.test(x.value) && x.value.length <= 120 ? x.value : ''),
    base = (t) => t.split(/[（(：:]/)[0].trim(),
    askBooks = (titles) => `SELECT ?n ?x (SAMPLE(?s) AS ?k) (SAMPLE(?en) AS ?e) (GROUP_CONCAT(DISTINCT ?w; separator="|") AS ?a) WHERE {
VALUES ?n { ${titles} }
?x rdfs:label|skos:altLabel ?n; wdt:P50 ?p; wikibase:sitelinks ?s; rdfs:label ?en. FILTER(LANG(?en) = "en")
?p rdfs:label|skos:altLabel ?w. FILTER(LANG(?w) IN ("zh", "zh-cn", "zh-hans", "en"))
} GROUP BY ?n ?x`;
  const readNames = (rows) =>
    Object.fromEntries(
      pick(rows)
        .map(([k, x]) => [k, good(x.e)])
        .filter(([, v]) => v),
    );
  // books: { i, t, a, ae }. Gives { i: English title }
  const readBooks = (rows, books) => {
    const got = {};
    for (const b of books) {
      const hit = rows
          .filter((x) => x.n.value === base(b.t) && good(x.e) && x.a.value.split('|').some((w) => w === b.ae || key(w) === key(b.a)))
          .sort((x, y) => y.k.value - x.k.value)[0],
        vol = b.t.match(/（(\d+)）/);
      if (hit) got[b.i] = hit.e.value + (vol ? ' ' + vol[1] : '');
    }
    return got;
  };
  const names = async (authors) => readNames(await run(ask(both(authors)))),
    titles = async (books) => readBooks(await run(askBooks(tags(books.map((b) => base(b.t))))), books);
  const run = async (query) => {
    const r = await fetch('https://query.wikidata.org/sparql', {
      method: 'POST',
      headers: { Accept: 'application/sparql-results+json' },
      body: new URLSearchParams({ query }),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(45000),
    });
    if (!r.ok) throw Error('Wikidata ' + r.status);
    return (await r.json()).results.bindings;
  };
  return { first, key, read, find, readNames, names, readBooks, titles };
})();
