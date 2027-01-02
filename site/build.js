// The browser's copy of build() in weread.py: turns WeRead's raw replies into what the page draws.
// Used only by the hosted version. test_weread.py checks that both give the same result.
const Build = (() => {
  const WEB = ['男生小说', '女生小说'];
  const BRACKET = { 美: '美国', 英: '英国', 日: '日本', 法: '法国', 德: '德国', 韩: '韩国', 俄: '俄罗斯', 意: '意大利', 加: '加拿大', 哥: '哥伦比亚', 智: '智利', 芬: '芬兰', 土: '土耳其', 挪: '挪威', 丹: '丹麦', 匈: '匈牙利', 捷: '捷克', 波: '波兰', 墨: '墨西哥', 秘: '秘鲁', 希: '希腊', 埃: '埃及', 爱: '爱尔兰', 苏: '俄罗斯', 苏联: '俄罗斯', 澳: '澳大利亚', 西: '西班牙', 葡: '葡萄牙', 荷: '荷兰', 比: '比利时', 奥: '奥地利', 以: '以色列', 印: '印度', 哥伦: '哥伦比亚', 爱尔: '爱尔兰' }; // prettier-ignore
  '中 清 明 宋 唐 元 晋 汉 隋 秦 周 春秋 战国 三国 魏 西汉 东汉 西晋 东晋 南朝 北朝 南北朝 五代 北宋 南宋 民国 近代 当代'
    .split(' ')
    .forEach((k) => (BRACKET[k] = '中国'));
  const day = (t) => (t ? new Date((+t + 28800) * 1000).toISOString().slice(0, 10) : ''); // dates are Beijing time, as in WeRead
  const today = () => day(Date.now() / 1000);
  const span = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  // Python rounds exact halves to the even neighbour
  const even = (x) => (Math.abs(x % 1) === 0.5 ? 2 * Math.round(x / 2) : Math.round(x));
  const tenth = (x) => (Math.abs((x * 4) % 2) === 1 ? even(x * 10) / 10 : +x.toFixed(1));
  const chars = (s, n) => [...s].slice(0, n).join('');
  const isWeb = (b) => WEB.some((c) => (b.category || '').startsWith(c));
  const data = (one, k) => one?.[k]?.data || {};

  // How far a book has been read, in percent; null if unknown
  const progress = (b, note, one) => {
    if (b?.finishReading) return 100;
    const got = data(one, 'progress').book;
    return note?.readingProgress ?? got?.progress ?? data(one, 'detail').readingProgress ?? (got ? 0 : null);
  };

  const cleanAuthor = (a) =>
    (a || '')
      .trim()
      .replace(/^[[【(（〔][^\]】)）〕]*[\]】)）〕]\s*/, '')
      .replace(/^(.{2,}?)(著绘|绘著|编著|\s*著)$/s, '$1')
      .trim();
  const names = (a) => a.replace(/([\u4e00-\u9fff]) (?=[\u4e00-\u9fff])/g, '$1;');
  const norm = (a) =>
    names(cleanAuthor(a))
      .split(/[；;,，、/&]/)[0]
      .replace(/著$/, '')
      .replace(/[·•．.・‧]/g, '·')
      .replace(/\s+/g, '');

  // authors.txt: one place per line, "国家 省份：author author"
  const library = (text) => {
    const lib = new Map();
    for (const line of text.split('\n')) {
      const k = line.indexOf('：');
      if (k < 0 || line.startsWith('#')) continue;
      const [g, ...p] = line.slice(0, k).trim().split(' ');
      for (const a of line
        .slice(k + 1)
        .trim()
        .split(/\s+/))
        lib.set(norm(a), [g, p.join(' ')]);
    }
    return lib;
  };

  // names.txt: "author = name | book = title | book = title"
  const english = (text) => {
    const who = new Map(),
      what = new Map();
    for (const line of text.split('\n')) {
      const [[a, e], ...books] = line
        .trim()
        .split(' | ')
        .map((p) => p.split(' = '));
      if (!e || line.startsWith('#')) continue;
      who.set(norm(a), e);
      for (const [t, x] of books) if (x) what.set(e + '\n' + t, x);
    }
    return (t, a) => {
      const [, base, vol] = t.match(/([^（(：:]*)(?:（(\d+)）)?/),
        ae = who.get(norm(a)),
        x = what.get(ae + '\n' + base.trim()),
        te = what.get(ae + '\n' + t) || (x && x + (vol ? ' ' + vol : ''));
      return { ...(te && { te }), ...(ae && { ae }) };
    };
  };

  const title = (raw) => {
    let t = raw
      .replace(/【.*?】|《?同名.*?原著》?/g, '')
      .replace(/^.{2,6}作品：|^我的第一本科学漫画书 /g, '')
      .replace(/（(.*?)）/g, (_, x) => ((x = x.split('｜')[0]), /^(卷?\d|上|下|壹|贰|叁)/.test(x) ? `（${x}）` : ''))
      .replace(/\s*\([^)]*\)$/, '');
    if (/^[\x00-\x7f]+$/.test(t.slice(0, 12)))
      t = t.replace(/[_+]/g, ' ').split(/:|\s*[-–]\s/).find((x) => x.trim() && !/^\s*a novel\s*$/i.test(x)) ?? raw; // prettier-ignore
    return chars(t.trim(), 34);
  };
  const tidy = (s) => (s || '').trim().replace(/\s+/g, ' ');
  const link = (b) => ((b.readerLink || '').startsWith('https://weread.qq.com/') ? b.readerLink : '');
  const tag = (b) => (b.category || '其他').split('-')[0];
  const mark = (b) => ({ ...(isWeb(b) && { web: 1 }), ...(b.secret && { sec: 1 }) });
  const by = (f) => (a, b) => ((a = f(a)), (b = f(b)), a < b ? -1 : a > b ? 1 : 0);

  // raw: { shelf, notebooks: [], years: {}, one: {} }; countries: every Chinese country name the map knows; named: from english()
  const build = (raw, lib, countries, named) => {
    const shelfAll = new Map(raw.shelf.books.map((b) => [b.bookId, b])),
      notes = new Map(raw.notebooks.map((x) => [x.bookId, x])),
      { years, one } = raw,
      known = new Set(countries),
      part = (i, k) => data(one[i], k),
      prog = (i) => progress(shelfAll.get(i), notes.get(i), one[i]),
      book = (i) => shelfAll.get(i) || (part(i, 'info').title ? part(i, 'info') : null);
    const place = (b) => {
      const a = (b.author || '').trim(),
        hit = lib.get(norm(a)),
        m = a.match(/^[[【(（〔]\s*([^\]】)）〕]+?)\s*[\]】)）〕]/);
      return hit || (m ? [BRACKET[m[1]] || (known.has(m[1]) ? m[1] : ''), ''] : ['', '']);
    };
    const entry = (i, y) => {
      const b = book(i),
        r = part(i, 'detail'),
        n = notes.get(i) || {},
        d = r.readDetail || {},
        [g, p] = place(b),
        a = cleanAuthor(b.author),
        s = day(d.beginReadingDate || r.readingBookDate),
        inYear = (x) => x.slice(0, 4) === y;
      let fd = day(r.finishedDate);
      if (!inYear(fd)) fd = fd ? '' : day(d.lastReadingDate || shelfAll.get(i)?.readUpdateTime);
      if (!inYear(fd)) fd = '';
      const hl = (part(i, 'highlights').updated || [])
        .filter((x) => (x.markText || '').trim())
        .map((x) => [x.chapterIdx ?? 0, parseInt((x.range || '0').split('-')[0]), x])
        .sort((u, v) => u[0] - v[0] || u[1] - v[1])
        .map((x) => x[2]);
      const ds = new Map();
      if (s) for (const x of d.data || []) ds.set(span(s, day(x.readDate)), (ds.get(span(s, day(x.readDate))) || 0) + x.readTime);
      const on = [...ds].sort((u, v) => u[0] - v[0]);
      return {
        i,
        t: title(b.title),
        a,
        an: names(a).split(/[；;]/)[0],
        ak: norm(a),
        g,
        p,
        ...named(title(b.title), a),
        d: fd,
        s,
        n: n.noteCount || 0,
        r: n.reviewCount || 0, // prettier-ignore
        l: link(b),
        m: even((r.readingTime || d.totalReadingTime || 0) / 60),
        q: r.totalReadDay || 0,
        z: part(i, 'words').n ?? null,
        w: (d.data || [])
          .filter((x) => inYear(day(x.readDate)))
          .map((x) => [span(`${y}-01-01`, day(x.readDate)) + 1, even(x.readTime / 60)]),
        c: tag(b),
        ...mark(b),
        ds: on.map(([k]) => k),
        dm: on.map(([, v]) => even(v / 60)),
        hl: hl.map((x) => tidy(x.markText)),
        hd: hl.map((x) => day(x.createTime)),
        th: (part(i, 'thoughts').reviews || [])
          .map((x) => x.review)
          .filter((x) => (x.content || '').trim())
          .map((x) => ({ q: tidy(x.abstract), c: x.content.trim(), d: day(x.createTime) })),
      };
    };
    const subs = new Set([...shelfAll.values()].filter((b) => !isWeb(b)).map((b) => (b.category || '').split('-').at(-1)));
    const plain = (c) =>
      !WEB.includes(c.parentCategoryTitle) &&
      !WEB.includes(c.categoryTitle) &&
      (c.categoryTitle === c.parentCategoryTitle || subs.has(c.categoryTitle));
    const byTime = (o) => Object.entries(o || {}).sort((a, b) => a[0] - b[0]);
    const oneYear = (y) => {
      const q = years[y],
        off = q.shareInfo?.finishReadingBookIds || [],
        end = `${y}-12-31`,
        mine = [...shelfAll]
          .filter(([i, b]) => !off.includes(i) && !b.finishReading && day(b.readUpdateTime).slice(0, 4) === y)
          .map(([i]) => i)
          .filter((i) => (prog(i) || 0) >= 5 || Object.keys(part(i, 'detail')).length);
      const stat = (q.readStat || []).find((x) => x.stat === '笔记');
      return {
        year: +y,
        asOf: (q.fetched || end) < end ? q.fetched : end,
        hours: tenth(q.totalReadTime / 3600),
        readDays: q.readDays,
        avg: even((q.dayAverageReadTime || 0) / 60),
        notes: stat ? +stat.counts.replace(/\D/g, '') : 0,
        days: byTime(q.dailyReadTimes).map(([k, v]) => [day(k), even(v / 60)]),
        months: byTime(q.readTimes).map(([, v]) => tenth(v / 3600)),
        fin: off.filter(book).map((i) => entry(i, y)).sort(by((e) => e.d || '9')), // prettier-ignore
        road: mine.map((i) => ({ ...entry(i, y), pg: prog(i) })).sort(by((e) => -(e.pg || 0))),
        unknown: off.filter((i) => !book(i)).length,
        cats: (q.preferCategory || [])
          .filter((c) => c.readingTime)
          .map((c) => [c.categoryTitle, tenth(c.readingTime / 3600), c.readingCount, +!plain(c)])
          .sort(by((c) => -c[1])),
      };
    };
    const W = Object.fromEntries(Object.keys(years).sort().map((y) => [y, oneYear(y)])); // prettier-ignore
    const shelf = [...shelfAll].map(([i, b]) => {
      const n = notes.get(i) || {},
        [g, p] = place(b);
      return { i, t: title(b.title), a: cleanAuthor(b.author), g, p, c: tag(b), ...named(title(b.title), b.author), u: day(b.readUpdateTime), n: (n.noteCount || 0) + (n.reviewCount || 0), pg: prog(i), e: +!!b.finishReading, l: link(b), ...mark(b) }; // prettier-ignore
    });
    for (const { albumInfo: a, albumInfoExtra: x } of raw.shelf.albums || [])
      shelf.push({ i: 'A' + a.albumId, t: title(a.name), a: a.authorName || '', g: '', p: '', c: '有声书', u: '', n: 0, pg: null, e: 0, l: '', au: 1, ...(x?.secret && { sec: 1 }) }); // prettier-ignore
    const all = Object.values(W);
    return {
      WR: W,
      SHELF: shelf,
      YEARS: all.map((w) => ({ y: w.year, h: w.hours, d: w.readDays, w: years[w.year].shareInfo?.finishReadingWordCount || 0 })),
      META: { asOf: all.map((w) => w.asOf).sort().at(-1) || today(), sprite: false, hide: [] }, // prettier-ignore
    };
  };
  return { build, library, english, progress, isWeb, day, today };
})();
