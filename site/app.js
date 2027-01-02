// With no data nothing is drawn; setup.js asks for the key (only on the reader's own computer)
if (window.WR && Object.keys(WR).length) {
  const $ = (i) => document.getElementById(i),
    X = (k, o) => E(txt(k, o)),
    GUEST = window.GUEST, // a page made for friends (export.js): to look at, only language, colours and the replay can be set
    E = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'),
    N = (n) => n.toLocaleString(LANGS[LANG][0]),
    // The pages in the header. A file made by export.js may hold only some of them
    EVERY = { year: '年度总结', years: '历年页', notes: '笔记', shelf: '书架' },
    PAGE = Object.keys(EVERY).filter((p) => !window.PAGES || PAGES.includes(p)),
    FEW = GUEST || !PAGE.includes('notes'); // only the notes on show are here, so there is nothing to choose from
  let page = PAGE[0]; // the one on screen
  // Everything taken from data.js. While an update runs, setup.js puts new data in place and fires 'data'
  let RAW,
    ys,
    POOL,
    FIN = []; // the finished books of the year on screen, in the order of the timeline
  const take = () => {
    RAW = window.WR;
    ys = Object.keys(RAW)
      .map(Number)
      .sort((a, b) => b - a);
    POOL = [
      ...new Map(
        ys
          .flatMap((y) => RAW[y].fin.concat(RAW[y].road))
          .concat(window.SHELF)
          .map((b) => [b.i, b]),
      ).values(),
    ];
  };
  take();
  const root = document.documentElement,
    calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
    all = (q, e = document) => [...e.querySelectorAll(q)],
    clamp = (x) => Math.max(0, Math.min(1, x));
  if (!calm) root.classList.add('anim'); // what waits to be seen is hidden only under .anim, which pictures leave out
  const tip = (v, l) => `data-tip="${E(v)}" data-lab="${E(l)}"`;
  // Hosted, covers come straight from WeRead's servers, and through our own address when they have to be drawn into a picture
  const pic = (i, draw) => (window.COVER ? COVER(i, draw) : 'cover/' + i);
  const sheet = (k) => (window.SHEETS || [])[Math.floor(k / 54)] || `covers-${Math.floor(k / 54) + 1}.jpg`;
  const no = (t) => `<span class="cv no">${E(t)}</span>`,
    cv = (b) =>
      META.sprite
        ? b.k < 0
          ? no(b.t)
          : `<span class="cv" style="background-image:url(${sheet(b.k)});background-position:${(((b.k % 54) % 9) / 8) * 100}% ${(Math.floor((b.k % 54) / 9) / 5) * 100}%"></span>`
        : `<span class="cv"><img src="${E(pic(b.i))}" alt="" loading="lazy" data-t="${E(b.t)}"></span>`;
  document.addEventListener(
    'error',
    (e) => {
      if (e.target.matches?.('.cv img')) {
        const c = e.target.parentNode;
        c.classList.add('no');
        c.textContent = e.target.dataset.t;
      }
    },
    true,
  );
  // Settings: data/settings.json (window.SET) on the reader's own computer, localStorage when hosted
  const DEF = {
      web: 0,
      audio: 0,
      priv: 1,
      hid: {},
      auto: 1, // look authors up on Wikidata; wiki keeps the answers, own what was filled in by hand
      wiki: {},
      own: {},
      tr: 1, // the same for English names: nw and nm, by book id, or '@' and the author's key
      nw: {},
      nm: {},
      fin: 90,
      road: 15,
      col: '灰绿',
      lang: '',
      look: '',
      hop: 'none',
      hold: 1500,
      xl: 'm',
      xq: 0,
      xv: 1, // privately read books in pictures: as on the page, unless switched off when saving
    },
    S = { ...DEF, ...(window.SET || store.get('wr-set', {})) };
  S.col = { 霜: '苔痕', 玄: '墨金', 雪: '绛紫', 蓝: '霁蓝' }[S.col[0]] || S.col; // the first names of the painted themes
  if (window.SET) window.SET = S; // export.js wants them as they are now
  const hid = (i) => !!(S.hid[i] ?? META.hide.includes(i)),
    vis = (b) => (S.web || !b.web) && (S.priv || !b.sec) && !hid(b.i);
  // Country and province: by hand first, then what came with the book, then Wikidata for what is still blank
  const placed = (b) => {
    const k = Who.key(b.a),
      w = S.auto && S.wiki[k],
      [g, p] = S.own[k] || (w && (!b.g || (b.g === w[0] && !b.p)) ? w : [b.g, b.p]);
    return { ...b, g, p };
  };
  // On the English page a book goes by its English title and author, where known; zt and za keep the originals.
  // shortcut: of several authors only the first is translated
  const english = (b) => {
    if (!en()) return b;
    const k = '@' + Who.key(b.a),
      t = S.nm[b.i] || b.te || (S.tr && S.nw[b.i]) || b.t,
      ae = b.a && (S.nm[k] || b.ae || (S.tr && S.nw[k]));
    return { ...b, t, a: ae ? b.a.replace(Who.first(b.a), () => ae) : b.a, an: ae || b.an, zt: b.t, za: b.a };
  };
  const from = (b) => english(placed(b));
  const hay = (b) => [b.t, b.a, b.zt, b.za].join(' ').toLowerCase();
  // data.js holds every book; filter by Settings, then work out what was finished and what is being read each year
  let WR, ALL, SHELF, YEARS, IDX, BY; // BY: the finished books of every author, latest first
  const calc = () => {
    WR = {};
    ALL = {};
    IDX = null;
    const when = {};
    [...ys].reverse().forEach((y) => {
      const W = RAW[y],
        r = W.road.filter(vis).map(from),
        un = r.filter((b) => !(b.pg >= S.fin)),
        fin = W.fin
          .filter(vis)
          .map(from)
          .concat(r.filter((b) => b.pg >= S.fin).map((b) => ({ ...b, near: 1, pg: null })))
          .sort((a, b) => (a.d || '9').localeCompare(b.d || '9'));
      WR[y] = {
        ...W,
        fin,
        road: un.filter((b) => b.pg >= S.road),
        cats: W.cats.filter((c) => S.web || !c[3]),
        np: window.SHELF.filter((b) => vis(b) && !b.au && !b.e && b.pg == null && b.u.startsWith(y)).length,
      };
      un.concat(fin).forEach((b) => {
        b.y = y;
        b.et = E(b.t);
        ALL[b.i] = b;
      });
      fin.forEach((b) => (when[b.i] = y));
    });
    SHELF = window.SHELF.filter((b) => vis(b) && (S.audio || !b.au)).map((b) => ({
      ...from(b),
      y: when[b.i] || 0,
      st: b.au ? 4 : when[b.i] || b.pg >= S.fin ? 3 : b.pg >= S.road ? 2 : b.u ? 1 : 0,
    }));
    SHELF.forEach((b) => (ALL[b.i] ??= b));
    // finished books since taken off WeRead's shelf still stand here, so a year has the same books on every page
    const there = new Set(SHELF.map((b) => b.i));
    BY = new Map();
    ys.forEach((y) =>
      [...WR[y].fin].reverse().forEach((b) => {
        if (window.SHELF.length && !there.has(b.i)) SHELF.push({ ...b, st: 3, u: b.d || '', n: b.n + b.r });
        const k = Who.key(b.za ?? b.a);
        if (k) BY.set(k, [...(BY.get(k) || []), b]);
      }),
    );
    YEARS = window.YEARS.map((r) => ({ ...r, f: WR[r.y].fin.length + WR[r.y].unknown }));
  };
  calc();
  const doy = (d) => Math.round((new Date(d + 'T00:00') - new Date(d.slice(0, 4) + '-01-01T00:00')) / 864e5);
  // Dialog for one book
  const place = (b) =>
    en()
      ? [b.p, b.g]
          .filter(Boolean)
          .map((x) => txt(x))
          .join(', ')
      : comma(b.g, b.p);
  // The box for an author's country. Its list (#wl) is in Settings; names work in either language, provinces also on their own
  const askWhere = (b) =>
    `<input type="text" list="wl" data-w="${E(b.za ?? b.a)}" data-i="${E(b.i)}" value="${E(place(b))}" placeholder="${X('国家或省份')}" aria-label="${E(b.a)} ${X('国家或省份')}">`;
  const flat = (s) => s.toLowerCase().replace(/[\s,，]/g, ''),
    SPOTS = [
      ...Object.keys(PLACE_EN)
        .filter((n) => PROV.features.some((f) => f.properties.n === n))
        .map((p) => ({ g: '中国', p })),
      ...Object.values(PLACES)
        .filter((v) => !/^(TW|HK|MO)/.test(v))
        .map((v) => ({ g: v.slice(3), p: '' })),
    ],
    spot = (s) => SPOTS.find((x) => [x.p || x.g, PLACE_EN[x.p || x.g], x.g + x.p, place(x)].some((n) => flat(n) === flat(s)));
  // English names filled in by hand: data-nm holds the book's id, or '@' and the author's key. Empty goes back to what is known
  const askName = (k, v, l) => `<label>${X(l)}<input type="text" maxlength="120" data-nm="${E(k)}" value="${E(v)}"></label>`;
  document.addEventListener('change', (e) => {
    const t = e.target,
      k = t.dataset.nm;
    if (!k) return;
    const nm = { ...S.nm },
      v = t.value.trim(),
      i = t.closest('details').dataset.i;
    v ? (nm[k] = v) : delete nm[k];
    put('nm', nm);
    open(i);
  });
  document.addEventListener('change', (e) => {
    const t = e.target,
      s = t.dataset.w != null && t.value.trim(),
      x = s && spot(s);
    if (s === false) return;
    t.setCustomValidity(s && !x ? txt('没这个地方') : '');
    if (!t.reportValidity()) return;
    const own = { ...S.own };
    x ? (own[Who.key(t.dataset.w)] = [x.g, x.p]) : delete own[Who.key(t.dataset.w)];
    put('own', own);
    if (dlg.contains(t)) open(t.dataset.i);
    else t.value = place(from(POOL.find((b) => b.i === t.dataset.i)));
  });
  const dlg = $('dlg'),
    thought = (t) =>
      `<article>${t.q ? `<blockquote><span>${E(short(t.q))}</span></blockquote>` : ''}<p class="say">${E(t.c)}</p><small>${en() ? full(t.d) : t.d.replace(/-/g, '.')}</small></article>`;
  // One window for three things: a book opens beside the page (side), stamps and lists in the middle
  const pane = (side) => {
    dlg.classList.toggle('beside', side);
    dlg.classList.remove('nx', 'pv');
    $('db').hidden = !side || row.length < 2;
    all('.dg .cur').forEach((e) => e.classList.remove('cur'));
    if (!dlg.open) dlg.showModal();
    else if (!dlg.contains(document.activeElement)) $('dx').focus({ preventScroll: true });
    dlg.scrollTop = 0;
  };
  // The list a book was opened from; the arrows go through it
  let row = [];
  const LISTS = '.yy, .heap, .tops, .aus, .far, #books, .wall, .sp, .gant, .bks, .mini, .now, .sky, .wl, .mates';
  const flip = (d) => {
    const n = row.length;
    if (n < 2) return;
    open(row[(row.indexOf(dlg.dataset.i) + d + n) % n]);
    void dlg.offsetWidth;
    dlg.classList.add(d > 0 ? 'nx' : 'pv');
  };
  // The days a book was read, as on the slip in a library book; a long list is folded
  const slip = (b) => {
    if (!b.ds?.length) return '';
    const L = b.ds.map((n, j) => [new Date(Date.parse(b.s) + n * 864e5).toISOString().slice(0, 10), b.dm?.[j]]),
      many = L[0][0].slice(0, 4) !== L.at(-1)[0].slice(0, 4),
      long = L.length > 15;
    let y = '';
    return `<h3>${X('哪天在读')}<span>${of('几天', L.length)}</span></h3><ol${long ? ' class="cut"' : ''}>${L.map(([d, m]) => {
      const head = many && d.slice(0, 4) !== y ? `<li class="yr">${d.slice(0, 4)}</li>` : '';
      y = d.slice(0, 4);
      return `${head}<li>${en() ? md(d) : d.slice(5).replace('-', '.')}${m == null ? '' : `<small>${m ? hm(m) : X('不到一分钟')}</small>`}</li>`;
    }).join('')}</ol>${long ? `<button class="all">${X('全部几天', { n: L.length })}</button>` : ''}`;
  };
  const open = (i) => {
    const b = ALL[i];
    if (!b) return;
    dlg.dataset.i = i;
    const F = [
      b.s && ['开始', full(b.s)],
      b.d && b.pg == null && ['读完', full(b.d)],
      b.m && ['花了', hm(b.m)],
      b.q && !b.ds?.length && ['读了', of('几天', b.q)],
      b.pg != null && b.st !== 3 && ['读到', b.pg + '%'],
      b.z && !comic(b) && ['字数', chars(b, b.z)],
      pace(b) && ['每分钟', chars(b, pace(b))],
      b.n && ['笔记', comma(of('几条划线', b.n), b.r && of('几条想法', b.r))],
    ].filter(Boolean);
    const mates = b.st < 3 && BY.get(Who.key(b.za ?? b.a)),
      k = b.g === '中国' && b.p ? 'p' : 'g';
    $('dc').innerHTML =
      `<div class="loan"><div class="card"><div class="tp"><div><h2 id="dt">${E(b.t)}</h2><p>${E(b.a)}</p>${b.g ? `<p>${E(place(b))}</p>` : ''}${b.zt && (b.zt !== b.t || b.za !== b.a) ? `<p class="zh" lang="zh-CN">${E(`${b.zt}　${b.za}`)}</p>` : ''}</div>${cv(b)}</div><div class="mid">${
        b.g && b.d && b.pg == null
          ? `<button class="sta" data-k="${k}" aria-label="${E(txt('作者国籍') + ' ' + txt(b[k]))}">${Stamps.svg(b[k], 0, b.d, k === 'p')}</button>`
          : ''
      }<dl>${F.map((f) => `<div><dt>${X(f[0])}</dt><dd>${E(f[1])}</dd></div>`).join('')}</dl></div>${slip(b)}</div>${b.near ? `<p>${X('算读完', { 进度: S.fin })}</p>` : ''}<div class="lk">${b.l ? `<a href="${E(b.l)}" target="_blank" rel="noopener">${X('打开微信读书')}</a>` : ''}${GUEST ? '' : `<button class="hide" data-h="${b.i}">${X('隐藏这本')}</button>`}${b.a && !b.au && !GUEST ? `<details class="wh"><summary>${X('改作者国家')}</summary>${askWhere(b)}</details>` : ''}${en() && !b.au && !GUEST ? `<details class="wh" data-i="${E(b.i)}"><summary>${X('改英文名')}</summary>${askName(b.i, b.t, '书名')}${b.a ? askName('@' + Who.key(b.za), b.an ?? Who.first(b.a), '作者') : ''}</details>` : ''}</div></div>${mates ? `<div class="th"><h3>${X('同一位作者', { 本数: mates.length })}</h3><div class="mates">${mates.map((m) => `<button data-b="${m.i}" aria-label="${E(m.t)}" ${tip(m.t, m.y)}>${cv(m)}<small>${m.y}</small></button>`).join('')}</div></div>` : ''}${
        b.th?.length
          ? `<div class="th">${b.th
              .slice()
              .sort((x, y) => x.d.localeCompare(y.d))
              .map(thought)
              .join('')}</div>`
          : b.r != null && !FEW
            ? `<div class="th"><p>${b.r ? X('想法没取到', { 条数: b.r }) : X('没写想法')}</p></div>`
            : ''
      }`;
    pane(true);
    $('dn').textContent = `${row.indexOf(i) + 1} / ${row.length}`;
    all(`#yy [data-b="${CSS.escape(i)}"]`).forEach((e) => e.classList.add('cur'));
  };
  const group = (k, n, l) => {
    $('dc').innerHTML =
      `<div class="bd" style="grid-template-columns:150px minmax(0,1fr)">${Stamps.svg(n, l.length, l.find((b) => b.d)?.d, k === 'p')}<div><h2 id="dt">${X(n)}</h2><p>${X('弹窗本数', { 本数: l.length })}</p></div></div><div class="th"><div class="wall">${tiles(l)}</div></div>`;
    pane(false);
  };
  $('dx').onclick = () => dlg.close();
  dlg.onclick = (e) => {
    if (e.target === dlg) dlg.close();
    const t = e.target.closest('[data-t]');
    if (t) flip(+t.dataset.t);
    const all = e.target.closest('.card .all');
    if (all) {
      all.previousSibling.classList.remove('cut');
      all.remove();
      $('dx').focus({ preventScroll: true });
    }
    // the stamp on the card: every finished book from there
    const k = e.target.closest('.sta')?.dataset.k,
      n = k && ALL[dlg.dataset.i][k];
    if (n)
      group(
        k,
        n,
        Object.values(ALL)
          .filter((b) => b[k] === n && b.d && b.pg == null)
          .sort((x, y) => x.d.localeCompare(y.d)),
      );
  };
  dlg.addEventListener('close', () => all('.dg .cur').forEach((e) => e.classList.remove('cur')));
  dlg.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!d || !dlg.matches('.beside') || e.target.matches('input')) return;
    e.preventDefault();
    flip(d);
  });
  let tx = 0;
  dlg.addEventListener('touchstart', (e) => (tx = e.touches[0].clientX), { passive: true });
  dlg.addEventListener('touchend', (e) => {
    const d = e.changedTouches[0].clientX - tx;
    if (dlg.matches('.beside') && Math.abs(d) > 60) flip(d < 0 ? 1 : -1);
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-b]'),
      i = b?.dataset.b;
    if (!b) return;
    const l = b.closest(LISTS);
    row = !l ? [i] : l.matches('.now') ? FIN.map((x) => x.i) : [...new Set(all('[data-b]', l).map((x) => x.dataset.b))];
    open(i);
  });
  // Beside the map: the book just lit up, or those of a province. Those of another country cover the whole side, over the map of China
  Atlas.onPick((s) => {
    const b = s.b,
      far = !!s.n && s.n !== '中国' && s.l[0]?.g === s.n,
      box = $('spot'),
      side = box.parentNode;
    if (far) {
      const n = s.l.length;
      box.innerHTML = `<div class="wh2"><h3>${E(txt(s.n))}</h3><span>${of('几本', n)}</span><button data-home>${X('回到省份图')}</button></div><div class="wl${n < 4 ? ' few' : ''}" style="--k:${n}">${s.l.map((b, i) => `<button data-b="${b.i}" style="--n:${i}">${cv(b)}<span>${E(b.t)}<small>${E(b.a)}</small></span><i>${b.d ? (cur === 'all' ? full(b.d) : md(b.d)) : X('没有日期')}</i></button>`).join('')}</div>`;
      const l = box.lastChild;
      l.classList.toggle('more', l.scrollHeight > l.clientHeight + 2);
      box.style.setProperty('--d', side.matches('.abroad') ? '0ms' : '500ms');
    }
    side.classList.toggle('abroad', far);
    box.inert = !far;
    side.firstChild.inert = far;
    if (far) return;
    $('now').innerHTML = b
      ? `<div class="bk1">${cv(b)}<div><button class="t" data-b="${b.i}">${E(b.t)}</button><p>${E(b.a)}</p><p>${E(place(b))}</p><p>${b.d ? X('卡片读完日期', { 日期: cur === 'all' ? full(b.d) : md(b.d) }) : X('卡片没有日期')}</p></div></div>`
      : s.n
        ? `<div class="wh2"><h3>${E(txt(s.n))}</h3><span>${of('几本', s.l.length)}</span></div><div class="mini">${s.l.map((b) => `<button data-b="${b.i}" aria-label="${E(b.t)}" ${tip(b.t, md(b.d))}>${cv(b)}</button>`).join('')}</div>`
        : `<p>${X('没有读完的书')}</p>`;
  });
  $('spot').addEventListener('click', (e) => {
    if (!e.target.closest('[data-home]')) return;
    $('zr').click();
    $('zr').focus({ preventScroll: true });
  });
  const cols = (a) => {
    const x = Math.max(...a.map((r) => r.v), 1),
      o = a.map((r) => r.v).sort((p, q) => p - q);
    return `<div class="cols">${a.map((r, i) => `<div style="--n:${i}" tabindex="0"${r.go ? ` role="button" data-${r.go}` : ''} ${tip(r.t ?? of('几小时', r.v), r.l)}><em>${r.s ?? (r.v >= 1 ? Math.round(r.v) : '')}</em><b style="height:${(r.v / x) * 88}%;background:var(--g${Math.floor((o.indexOf(r.v) * 3) / o.length)})"></b></div>`).join('')}</div><div class="ax">${a.map((r, i) => `<span style="--n:${i}">${r.x}<small>${!r.f ? '' : en() && a.length > 6 ? r.f : of('几本', r.f)}</small></span>`).join('')}</div>`;
  };
  const sec = (id, cls, h, sub, body) =>
    `<section id="${id}" class="${cls}"><div class="in"><h2>${h}</h2>${sub ? `<p class="sub">${sub}</p>` : ''}${body}</div></section>`;
  // Chapter headings; the first chapter's heading is the line above the map
  const chap = (id, k, body = '') =>
    `<section id="${id}" class="chap${body ? '' : ' only'}"><div class="in"><h2>${X(k)}</h2>${body}</div></section>`;
  const tot = (W) => W.fin.length + (W.unknown || 0);
  const lvl = (b) => b.r * 2 + b.n;
  const dots = (b) => (b.d ? b.d.replace(/-/g, '.') : X('没有日期'));
  const tiles = (l, sm = dots) =>
    l.map((b) => `<button data-b="${b.i}">${cv(b)}<span class="t">${E(b.t)}</span><small>${sm(b)}</small></button>`).join('');
  // Opening: each digit of the year is a 3×5 grid, one book per cell in the order finished; if there are too many books, keep those with the most notes
  const DG = {
    0: '111101101101111',
    1: '010110010010111',
    2: '111001111100111',
    3: '111001111001111',
    4: '101101111001001',
    5: '111100111001111',
    6: '111100111101111',
    7: '111001001001001',
    8: '111101111101111',
    9: '111101111001111',
  };
  const slots = (y, fin) => {
    const n = [...String(y)]
      .map((c) => DG[c])
      .join('')
      .replace(/0/g, '').length;
    return fin.length <= n
      ? fin
      : [...fin]
          .sort((a, b) => lvl(b) - lvl(a))
          .slice(0, n)
          .sort((a, b) => (a.d || '9').localeCompare(b.d || '9'));
  };
  // .pl holds an ink plate behind every cell in use: the outline that makes the digits readable
  const digits = (y, fin) => {
    const s = slots(y, fin);
    let i = 0;
    return [...String(y)]
      .map(
        (c) =>
          `<div class="dg">${['pl sh', 'pl'].map((k) => `<div class="${k}">${[...DG[c]].map((v) => `<u${v === '0' ? '' : ' class="on"'}></u>`).join('')}</div>`).join('')}${[
            ...DG[c],
          ]
            .map((v) => {
              if (v === '0') return '<s></s>';
              const b = s[i++];
              return b ? `<i data-b="${b.i}">${cv(b)}</i>` : '<i class="e"></i>';
            })
            .join('')}</div>`,
      )
      .join('');
  };
  // Blank covers turn over in the order the books were finished: slowly, then fast, then slowly again. The title counts along,
  // and once all of them are there the year breathes once
  let turning,
    title = () => {}; // the title with the count at the share u, set for every year
  const beat = (u) => (u < 0.5 ? (2 * u) ** 0.4 / 2 : 1 - (2 - 2 * u) ** 0.4 / 2);
  const turned = () => {
    clearInterval(turning);
    $('yy').classList.remove('turn');
    title();
  };
  // Returns how long it takes
  const turn = () => {
    const y = $('yy'),
      l = all('i[data-b]', y);
    if (calm || !l.length) return 0;
    Themes.rise();
    const ms = Math.min(2700, 500 + l.length * 110),
      at = l.map((_, k) => 560 + beat(k / Math.max(1, l.length - 1)) * ms),
      end = at.at(-1) + 1500,
      t0 = performance.now(),
      say = () => {
        const t = performance.now() - t0;
        t > end ? turned() : title(at.filter((x) => x + 260 <= t).length / l.length);
      };
    l.forEach((e, k) => e.style.setProperty('--t', at[k] + 'ms'));
    y.style.setProperty('--bt', at.at(-1) + 150 + 'ms');
    y.classList.remove('turn');
    void y.offsetWidth;
    y.classList.add('turn');
    clearInterval(turning);
    turning = setInterval(say, 40);
    say();
    return end;
  };
  // The line under the year says which book the pointer is on
  {
    const y = $('yy'),
      box = y.parentNode,
      on = (e) => e.pointerType !== 'touch' && e.target.closest('i[data-b]');
    y.addEventListener('pointerover', (e) => {
      const i = on(e),
        b = i && ALL[i.dataset.b];
      box.classList.toggle('on', !!b);
      if (!b) return;
      const at = b.g === '中国' && b.p ? b.p : b.g;
      $('rd').innerHTML =
        `<b>${E(b.t)}</b><span>${E(comma(b.a, at && txt(at), b.d && txt('卡片读完日期', { 日期: md(b.d) }), b.m && txt('那年时长', { 时长: hm(b.m) })))}</span>`;
    });
    y.addEventListener('pointerleave', () => box.classList.remove('on'));
    y.addEventListener('pointermove', (e) => {
      const i = on(e);
      if (!i || calm) return;
      const r = i.getBoundingClientRect(),
        x = clamp((e.clientX - r.left) / r.width),
        z = clamp((e.clientY - r.top) / r.height);
      i.style.setProperty('--ry', (x - 0.5) * 18 + 'deg');
      i.style.setProperty('--rx', (0.5 - z) * 14 + 'deg');
      i.style.setProperty('--mx', x * 100 + '%');
      i.style.setProperty('--my', z * 100 + '%');
    });
  }
  // On the way down to the map every cover leaves the year and lands on its day of the timeline; on the way up it flies back
  let FA = null,
    due = 0;
  const fall = () => {
    const box = $('fall');
    box.innerHTML = '';
    FA = null;
    all('.gone, .wait').forEach((e) => e.classList.remove('gone', 'wait'));
    if (calm || $('open').hidden || $('p-year').hidden || root.matches('.still')) return;
    // done when the timeline is a third of the window above its lower edge, so the way there and the landing are both in sight
    const line = $('dots').getBoundingClientRect().bottom + scrollY - innerHeight * 0.66;
    const at = (e) => {
        const r = e.getBoundingClientRect();
        return [r.left + scrollX, r.top + scrollY, r.width];
      },
      day = new Map(all('#dots i').map((d) => [FIN[d.dataset.x]?.i, d]));
    const l = all('#yy i[data-b]')
      .map((from, k) => {
        const to = day.get(from.dataset.b);
        if (!to) return;
        const c = document.createElement('i'),
          a = at(from);
        c.innerHTML = from.innerHTML;
        c.style.width = a[2] + 'px';
        box.append(c);
        return { from, to, c, a, z: at(to), k, st: -1 };
      })
      .filter(Boolean);
    FA = { l, n: l.length, end: Math.max(line, innerHeight * 0.3) };
    step();
  };
  const soon = () => {
    cancelAnimationFrame(due);
    due = requestAnimationFrame(() => (due = requestAnimationFrame(fall)));
  };
  const step = () => {
    if (!FA) return;
    const P = clamp((scrollY - 24) / (FA.end - 24));
    if (P === FA.at) return;
    FA.at = P;
    $('state').classList.toggle('wait', P < 1); // it sums up what is still landing
    FA.l.forEach((o) => {
      const p = clamp(P * 1.6 - 0.6 * (o.k / FA.n)),
        e = p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2,
        st = p <= 0 ? 0 : p >= 1 ? 2 : 1;
      if (st !== o.st) {
        o.st = st;
        o.from.classList.toggle('gone', st > 0);
        o.to.classList.toggle('wait', st < 2);
        o.c.style.visibility = st === 1 ? 'visible' : 'hidden';
      }
      if (st !== 1) return;
      const [x, y, w] = o.a,
        z = o.z,
        r = Math.sin(Math.PI * e) * ((o.k % 5) - 2) * 4;
      o.c.style.transform = `translate(${x + (z[0] - x) * e}px, ${y + (z[1] - y) * e}px) scale(${1 + (z[2] / w - 1) * e}) rotate(${r}deg)`;
    });
  };
  addEventListener('scroll', step, { passive: true });
  addEventListener('resize', () => matchMedia('(pointer: fine)').matches && soon()); // a phone's address bar resizes the window all the time
  new MutationObserver(soon).observe($('dots'), { childList: true });
  // Cover images for the poster
  const imgs = {},
    img = (s) =>
      (imgs[s] ??= new Promise((r) => {
        const m = new Image();
        m.onload = () => r(m);
        m.onerror = () => r(null);
        m.src = s;
      }));
  const cut = async (b) => {
    if (META.sprite) {
      const m = b.k < 0 ? null : await img(sheet(b.k));
      return m && [m, ((b.k % 54) % 9) * 250, Math.floor((b.k % 54) / 9) * 360, 250, 360];
    }
    const m = await img(pic(b.i, true));
    return m && [m, 0, 0, m.naturalWidth, m.naturalHeight];
  };
  // Poster: always light, saved as a 1080×1620 picture. It has a page of its own in the export window
  let pc = 1,
    dl = null;
  const web = !!window.claude?.use;
  const posterBox = () =>
    `<div class="po"><canvas id="pv" width="1080" height="1620" role="img"></canvas><i class="e" id="pb" hidden></i><div class="pctl"><div class="opt" role="group" aria-label="${X('海报标题')}"><button data-pc="1">${X('带封面')}</button><button data-pc="0">${X('不带封面')}</button></div><button class="play" id="ps"${web && !dl ? ' hidden' : ''}>${X('存成图片')}</button><p id="pe" class="sub" role="status"></p></div></div>`;
  let pr = 0;
  const drawPoster = async (W) => {
    const id = ++pr,
      c = $('pv'),
      x = c.getContext('2d'),
      y = W.year,
      s = slots(y, W.fin),
      w = 96,
      h = 138,
      g = 3,
      G = 48,
      x0 = 84,
      y0 = 84,
      serif = '"Noto Serif SC","Songti SC",serif',
      sans = '"Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif';
    const ns = new Set(W.fin.map((b) => b.g).filter(Boolean)).size,
      R = [
        [txt('海报读完'), tot(W), unit('几本', tot(W))],
        ns && [txt('海报国家'), ns, unit('几国', ns)],
        [txt('海报时长'), Math.round(W.hours), txt('小时')],
      ].filter(Boolean);
    document.querySelectorAll('[data-pc]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.pc === pc));
    c.setAttribute('aria-label', comma(y, ...R.map((r) => r.join(' '))));
    const cs = await Promise.all(s.map((b) => (pc ? cut(b) : null)));
    await Promise.all([
      document.fonts.load(`900 92px ${serif}`, '0123456789'),
      document.fonts.load(`400 28px ${sans}`, R.flat().join('')),
    ]).catch(() => {});
    if (id !== pr || !c.isConnected) return;
    const blank = ['backgroundColor', 'borderLeftColor'].map((k) => getComputedStyle($('pb'))[k]);
    x.fillStyle = '#f4f4f2';
    x.fillRect(0, 0, 1080, 1620);
    const cells = [...String(y)].flatMap((ch, k) =>
      [...DG[ch]].flatMap(
        (v, j) =>
        v === '0' ? [] : [[x0 + (k % 2) * (3 * w + 2 * g + G) + (j % 3) * (w + g), y0 + (k >> 1) * (5 * h + 4 * g + G) + Math.floor(j / 3) * (h + g)]], // prettier-ignore
      ),
    );
    // the same ink outline as on the page: plates a little larger than the covers, all of them before the first cover
    const plates = () =>
      cells.forEach(([px, py]) => {
        x.beginPath();
        x.roundRect(px - 4, py - 4, w + 8, h + 8, 5);
        x.fill();
      });
    x.fillStyle = '#1b1b1a';
    if (pc) {
      Object.assign(x, { shadowColor: 'rgb(0 0 0 / 0.18)', shadowBlur: 24, shadowOffsetY: 10 });
      plates();
      x.shadowColor = 'transparent';
      plates();
    }
    cells.forEach(([px, py], q) => {
      if (q >= s.length) {
        x.fillStyle = blank[0];
        x.fillRect(px, py, w, h);
        x.fillStyle = blank[1];
        x.fillRect(px, py, 7, h);
        return;
      }
      x.fillStyle = pc ? '#c9c9c4' : '#1b1b1a';
      x.fillRect(px, py, w, h);
      if (cs[q]) x.drawImage(...cs[q], px, py, w, h);
    });
    let by = 1620 - 84;
    R.reverse().forEach((r) => {
      x.fillStyle = '#1b1b1a';
      x.font = `900 92px ${serif}`;
      x.fillText(r[1], 790, by);
      const m = x.measureText(r[1]).width;
      x.font = `400 28px ${sans}`;
      x.fillText(r[2], 790 + m + 10, by);
      x.fillStyle = '#5f5f5b';
      x.fillText(r[0], 790, by - 96);
      by -= 196;
    });
  };
  // claude.ai hosts the page in a sandbox where saving a file goes through its own API
  if (web)
    claude
      .use('downloads')
      .then((d) => {
        dl = d;
        if (d) all('#ps, #xs').forEach((e) => (e.hidden = false));
      })
      .catch(() => {});
  document.addEventListener('click', async (e) => {
    const t = e.target.closest('[data-pc],#ps');
    if (!t) return;
    if (t.dataset.pc) {
      pc = +t.dataset.pc;
      drawPoster(WR[cur]);
      return;
    }
    saveImg(await new Promise((r) => $('pv').toBlob(r, 'image/png')), `reading-${cur}.png`, $('pe'));
  });
  const saveImg = async (b, n, msg) => {
    try {
      if (web) await dl.save({ filename: n, data: b });
      else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(b);
        a.download = n;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4e3);
      }
      msg.textContent = '';
    } catch (e) {
      if (e?.code !== 'declined') msg.textContent = txt('没存成');
    }
  };
  // Highlights and thoughts the reader picks
  let picks = [],
    py = 0;
  const texts = (b, k) => (k === 'h' ? b.hl || [] : b.th || []);
  const best = (b, k) => {
    const a = texts(b, k),
      s = a.map((t, i) => [Math.abs((k === 'h' ? t : t.c).length - (k === 'h' ? 42 : 60)), i]).sort((x, y) => x[0] - y[0]);
    return s[0]?.[1] ?? 0;
  };
  const fresh = (i) => {
    const b = ALL[i],
      k = b.th?.length ? 't' : 'h';
    return { i, k, x: best(b, k) };
  };
  const noted = (fin) => fin.filter((b) => b.th?.length || b.hl?.length).sort((a, b) => lvl(b) - lvl(a));
  const chosen = (T, sv) =>
    T.slice(0, 3).map((t, j) => {
      const p = sv[j],
        b = p && T.find((t) => t.i === p.i);
      return b && texts(b, p.k)[p.x] != null ? p : fresh(t.i);
    });
  const drawPick = (j) => {
    const p = picks[j],
      b = ALL[p.i],
      a = texts(b, p.k),
      t = a[p.x],
      c = $('pk' + j);
    c.dataset.now = p.k;
    c.querySelector('.cvw').innerHTML = cv(b);
    c.querySelector('select').value = p.i;
    c.querySelector('.sm').textContent = comma(b.a, of('几条划线', b.n), of('几条想法', b.r));
    c.querySelectorAll('[data-k]').forEach((q) => {
      q.setAttribute('aria-pressed', q.dataset.k === p.k);
      q.hidden = !texts(b, q.dataset.k).length;
    });
    c.querySelector('.tx').innerHTML =
      p.k === 'h'
        ? `<blockquote><span>${E(short(t))}</span></blockquote>`
        : `${t.q ? `<blockquote><span>${E(short(t.q))}</span></blockquote>` : ''}<p class="say">${E(t.c)}</p>`;
    c.querySelector('.tx').scrollTop = 0;
    c.style.setProperty('--md', Math.max(0.5, Math.min(1.7, short(p.k === 'h' ? t : t.q || '').length * 0.013)) + 's');
    c.querySelector('.ft').style.display = FEW && a.length < 2 ? 'none' : '';
    c.querySelector('.ft span').textContent = `${p.x + 1} / ${a.length}`;
  };
  const list = (j) => {
    const p = picks[j],
      b = ALL[p.i];
    $('dc').innerHTML =
      `<div class="bd">${cv(b)}<div><h2 id="dt">${X('挑一条')}</h2><p>${E(quoted(b.t))} ${X(p.k === 'h' ? '划线' : '想法')}</p></div></div><div class="th" style="gap:6px">${texts(
        b,
        p.k,
      )
        .map(
          (t, x) =>
            `<button data-set="${j},${x}" aria-pressed="${x === p.x}" style="text-align:left;padding:12px 14px;line-height:1.6">${E(p.k === 'h' ? short(t) : t.c.length > 120 ? t.c.slice(0, 120) + '…' : t.c)}</button>`,
        )
        .join('')}</div>`;
    pane(false);
  };
  const setPick = (j, o) => {
    Object.assign(picks[j], o);
    store.set('wr-pick-' + py, picks);
    $('pick').classList.add('go');
    drawPick(j);
  };
  document.addEventListener('click', (e) => {
    const s = e.target.closest('[data-set]');
    if (s) {
      const [j, x] = s.dataset.set.split(',').map(Number);
      setPick(j, { x });
      dlg.close();
      return;
    }
    const c = e.target.closest('[data-pk]');
    if (!c) return;
    const j = +c.dataset.pk,
      p = picks[j],
      b = ALL[p.i],
      t = e.target.closest('button');
    if (!t) return;
    const n = texts(b, p.k).length;
    if (t.dataset.k) setPick(j, { k: t.dataset.k, x: best(b, t.dataset.k) });
    else if (t.dataset.go) setPick(j, { x: (p.x + +t.dataset.go + n) % n });
    else if (t.dataset.all) list(j);
  });
  document.addEventListener('change', (e) => {
    const c = e.target.closest('[data-pk]');
    if (c && e.target.tagName === 'SELECT') setPick(+c.dataset.pk, fresh(e.target.value));
  });
  const P4 = ['24%', '46%', '72%', '100%'], // four steps of the chart colour for the minutes of a day
    lv = (m) => (m < 30 ? 0 : m < 60 ? 1 : m < 120 ? 2 : 3);
  // One year
  const year = (W) => {
    const y = W.year,
      pv = WR[y - 1],
      fin = W.fin,
      out = [];
    const has = W.days.reduce((s, d) => s + d[1], 0) / 60 >= W.hours * 0.9;
    out.push(
      chap(
        'when',
        '第二章',
        `${has ? '' : `<p class="sub">${X('没有日历')}</p>`}<div class="big">${[
          [X('总时长'), W.hours, () => txt('小时'), pv?.hours],
          [X('读完'), tot(W), (n) => unit('几本', n), pv && tot(pv)],
          [X('翻开过书'), W.readDays, (n) => unit('几天', n), pv?.readDays],
          [X('笔记数'), W.notes, () => txt('条'), pv?.notes],
        ]
          .map(
            (r) =>
              `<div><p>${r[0]}</p><b data-to="${r[1]}">${N(r[1])}<small>${E(r[2](r[1]))}</small></b>${r[3] != null ? `<p>${X('去年', { 年: y - 1, 数: N(r[3]), 单位: r[2](r[3]) })}</p>` : ''}</div>`,
          )
          .join('')}</div>`,
      ),
    );
    const fd = new Set(fin.map((b) => b.d));
    if (has) {
      const mx = W.days.reduce((a, b) => (b[1] > a[1] ? b : a));
      let n = 0;
      out.push(
        sec(
          'cal',
          'pale',
          X('日历标题'),
          X('日历说明', { 平均: W.avg, 日期: md(mx[0]), 时长: hm(mx[1]) }),
          `<div class="cal" role="img" aria-label="${y} ${X('日历标题')}">${Array.from(
            { length: 12 },
            (_, m) =>
              `<div><span ${tip(of('几小时', W.months[m]), comma(month(m + 1), `${txt('读完')} ${of('几本', fin.filter((b) => +b.d.slice(5, 7) === m + 1).length)}`))}>${month(m + 1)}</span>${W.days
                .filter((d) => +d[0].slice(5, 7) === m + 1)
                .map((d) =>
                  d[0] > W.asOf || !d[1]
                    ? `<i class="off" style="--n:${n++}"></i>`
                    : `<i${fd.has(d[0]) ? ' class="f"' : ''} style="--p:${P4[lv(d[1])]};--n:${n++}" data-day="${d[0]}"></i>`,
                )
                .join('')}</div>`,
          ).join(
            '',
          )}</div><div class="key2">${['不到 30 分钟', '30 到 60 分钟', '1 到 2 小时', '2 小时以上'].map((t, i) => `<span><b class="lv" style="--p:${P4[i]}"></b>${X(t)}</span>`).join('')}<span><b style="background:var(--done)"></b>${X('日历读完')}</span></div>`,
        ),
      );
    }
    draw([pass(fin, W), authorSec(y, fin), ...out, timeSec(W), ...books(W, fin), y >= newest() && daySec()]);
    after(W);
  };
  // Pointing at a day lists what was read; `rest` is time in books that are not on the page
  let DAYS = [0];
  const dayCard = (i) => {
    const c = $('dayc'),
      d = i?.dataset.day;
    c.classList.toggle('on', !!d);
    if (!d) return;
    const W = WR[cur];
    if (DAYS[0] !== W) {
      const m = {};
      new Map(W.fin.concat(W.road).map((b) => [b.i, b])).forEach((b) => (b.w || []).forEach(([n, t]) => (m[n] ??= []).push([b, t])));
      DAYS = [W, m];
    }
    const L = (DAYS[1][doy(d) + 1] || []).sort((a, b) => b[1] - a[1]),
      sum = W.days.find((x) => x[0] === d)[1],
      rest = sum - L.slice(0, 5).reduce((s, x) => s + x[1], 0);
    c.innerHTML = `<h4>${md(d)}<em>${hm(sum)}</em></h4>${L.slice(0, 5)
      .map(([b, t]) => `<p>${cv(b)}<b>${E(b.t)}</b><em${b.d === d ? ` class="f">${X('读完')}` : `>${hm(t)}`}</em></p>`)
      .join('')}${rest > 1 ? `<p><span></span><b>${X('其他')}</b><em>${hm(rest)}</em></p>` : ''}`;
    const r = i.getBoundingClientRect(),
      h = c.offsetHeight;
    c.style.left = Math.max(10, Math.min(innerWidth - 280, r.left + r.width / 2 - 135)) + 'px';
    c.style.top = (r.top - h - 14 > 66 ? r.top - h - 14 : r.bottom + 14) + 'px';
  };
  document.addEventListener('pointerover', (e) => dayCard(e.target.closest?.('.cal i')));
  addEventListener('scroll', () => $('dayc').classList.remove('on'), { passive: true });
  // The first time a section is looked at its parts arrive one after another. `seen` ends the wait, `go` runs the motion;
  // a section drawn again for the same year has had its turn
  const count = (e) => {
    const b = e.firstChild,
      n = +e.dataset.to,
      k = (e.dataset.to.split('.')[1] || '').length,
      t0 = performance.now(),
      f = (t) => {
        const u = clamp((t - t0) / 950);
        b.data =
          u < 1 ? (n * (1 - (1 - u) ** 4)).toLocaleString(LANGS[LANG][0], { minimumFractionDigits: k, maximumFractionDigits: k }) : N(n);
        if (u < 1) requestAnimationFrame(f);
      };
    requestAnimationFrame(f);
  };
  // Rows still below the window wait for their own turn
  const late = new IntersectionObserver(
    (l) =>
      l
        .filter((x) => x.isIntersecting)
        .forEach((x, i) => {
          late.unobserve(x.target);
          x.target.style.setProperty('--n', i);
          x.target.style.setProperty('--b', '0ms');
          x.target.classList.remove('later');
        }),
    { rootMargin: '0px 0px -15% 0px' },
  );
  const enter = (s) => {
    s.classList.add('seen');
    if (calm || root.matches('.still')) return;
    new Set(/^(cal|ymon)$/.test(s.id) ? [] : all('[style*="--n:"]', s).map((e) => e.closest('.cols, .ax') || e)).forEach((e) => {
      if (e.getBoundingClientRect().top < innerHeight * 0.9) return;
      e.classList.add('later');
      late.observe(e);
    });
    s.classList.add('go');
    if (/^y(lit|cn)$/.test(s.id)) relive(s.id);
    all('[data-to]', s).forEach(count);
  };
  // It starts when the top of what moves gets to the middle of the window: half of it is above the lower quarter, or a sixth of the window, or as much
  // as a low window can show there. Left before the end, it starts again next time
  const mover = (s) => s.querySelector('.big, .cal, .cols, .stamps, .heap, .pick, .sp, .aus, .sky, .mos, .wd') || s,
    left = (s) =>
      Math.max(
        0,
        ...s
          .getAnimations({ subtree: true })
          .filter((a) => a.playState === 'running')
          .map((a) => a.effect.getComputedTiming().endTime - a.currentTime),
      );
  const eye = new IntersectionObserver(
    (l) =>
      l.forEach((x) => {
        const s = x.target.closest('section');
        if (!s) return eye.unobserve(x.target); // drawn again in the meantime
        if (!s.matches('.seen')) {
          const room = innerHeight * 0.75 - 61 - (x.boundingClientRect.top - s.getBoundingClientRect().top); // with the heading at the top
          const need = Math.max(1, Math.min(innerHeight * 0.18, room * 0.9));
          return !run && (x.intersectionRatio >= 0.5 || x.intersectionRect.height >= need) && enter(s);
        }
        if (x.isIntersecting) return;
        if (s.matches('.go') && left(s) > 150) s.classList.remove('seen', 'go');
        else eye.unobserve(x.target);
      }),
    { threshold: Array.from({ length: 31 }, (_, i) => i / 50), rootMargin: '0px 0px -25% 0px' },
  );
  const watch = () =>
    all(':is(#body, #p-years) section:not(.seen)').forEach((s) => {
      const m = mover(s);
      eye.unobserve(m);
      eye.observe(m);
    });
  let drawn;
  const draw = (a) => {
    const was = drawn === cur ? all('#body .seen').map((e) => e.id) : [];
    drawn = cur;
    eye.disconnect();
    late.disconnect();
    $('body').innerHTML = a.filter(Boolean).join('');
    was.forEach((i) => $(i)?.classList.add('seen'));
    watch();
    even();
    contents();
    // Below the highlights the ground alternates, whichever of those sections there are
    let e = $('pick') || $('fin');
    for (let on = !$('pick'); (e = e?.nextElementSibling); on = !on) e.classList.toggle('pale', on);
    fit();
  };
  // Sections with a switch. V is what the reader chose last; a choice this year does not have falls back to the first
  const V = store.get('wr-view', {}),
    PART = {},
    part = (id, views) => {
      const keys = Object.keys(views).filter((k) => views[k]);
      PART[id] = () => {
        const on = keys.includes(V[id]) ? V[id] : keys[0];
        return `${keys.length > 1 ? `<div class="sw" role="group" aria-label="${X('怎么看')}">${keys.map((k) => `<button data-v="${k}" aria-pressed="${k === on}">${X(k)}</button>`).join('')}</div>` : ''}${views[on]()}`;
      };
      return keys.length ? `<div class="vw">${PART[id]()}</div>` : '';
    };
  // Covers l go from where they stood (old) to where they are now. They first line up above `box` in the order they stood in, so none
  // crosses another and the shelf is empty; then they come down one by one
  const UP = 640, // up to the line
    FALL = 760, // and down again
    idOf = (e) => e.closest('[data-b]').dataset.b,
    stand = (q) =>
      new Map(
        calm
          ? []
          : all(q)
              .map((e) => [idOf(e), e.getBoundingClientRect()])
              .filter(([, r]) => r.top < innerHeight),
      ),
    spread = (l, most) => Math.min(46, most / l.length); // from one cover to the next
  const settle = (l, old, box, each) => {
    const to = new Map(l.map((e) => [e, e.getBoundingClientRect()])),
      c = to.get(l[0]).width,
      line = l
        .filter((e) => old.has(idOf(e)))
        .sort((p, q) => old.get(idOf(p)).left - old.get(idOf(q)).left || old.get(idOf(q)).top - old.get(idOf(p)).top),
      gap = Math.min(c / 2 + 2, (box.width - c / 2) / Math.max(1, line.length - 1)),
      x0 = box.left + (box.width - gap * (line.length - 1) - c / 2) / 2;
    l.forEach((e, n) => {
      const a = old.get(idOf(e)),
        z = to.get(e),
        go = UP + 160 + n * each,
        o = { duration: go + FALL, fill: 'backwards' };
      if (!a) return e.animate([{ opacity: 0 }, {}], { duration: 500, delay: go, fill: 'backwards' });
      const x = (d, by) => ({ transformOrigin: '0 0', transform: `translateX(${d}px) scale(${by})` }),
        y = (d) => ({ translate: `0 ${d}px` }),
        path = (p, q, r, down) => [
          { ...p, easing: 'cubic-bezier(.45, 0, .3, 1)' },
          { ...q, offset: UP / o.duration },
          { ...q, offset: go / o.duration, easing: down },
          r,
        ];
      // sideways and down at different rates, so the way is a curve
      e.animate(
        path(x(a.left - z.left, a.width / z.width), x(x0 + line.indexOf(e) * gap - z.left, 0.5), x(0, 1), 'cubic-bezier(.3, 0, .3, 1)'),
        o,
      );
      e.animate(path(y(a.top - z.top), y(box.top - 24 - z.top), y(0), 'cubic-bezier(.5, 0, .5, 1)'), o);
    });
  };
  // Another view of the same books: they line up above the shelf and come down stack by stack from the left. On a phone the new stacks fade in.
  // Without `keep` the choice is not remembered. Returns how long it takes
  const swap = (id, k, keep) => {
    const w = $(id).querySelector('.vw'),
      old = new Map(calm ? [] : all('.heap [data-b]', w).map((e) => [e.dataset.b, e.getBoundingClientRect()])),
      h = w.offsetHeight,
      was = V[id];
    V[id] = k;
    w.innerHTML = PART[id]();
    if (keep) store.set('wr-view', V);
    else V[id] = was;
    fit();
    if (!old.size) return (enter($(id)), 0); // no covers to move: the new view comes in like the section did
    const l = all('.heap [data-b]', w),
      each = spread(l, 1900),
      end = innerWidth < 768 ? 1200 : UP + 160 + l.length * each + FALL;
    all('.bin b', w).forEach((e) => e.animate([{ color: 'transparent' }, {}], 600));
    all('.bin', w).forEach((e, i, a) =>
      e.querySelector('small').animate([{ opacity: 0 }, {}], {
        duration: 400,
        delay: innerWidth < 768 ? (i * 700) / a.length + 450 : UP + 160 + l.indexOf(all('[data-b]', e).at(-1)) * each + FALL * 0.85,
        fill: 'backwards',
      }),
    );
    if (innerWidth < 768)
      all('.bin p', w).forEach((e, i, a) =>
        e.animate([{ opacity: 0, translate: '0 16px' }, {}], {
          duration: 520,
          delay: (i * 700) / a.length,
          fill: 'backwards',
          easing: 'ease-out',
        }),
      );
    else settle(l, old, w.querySelector('.heap').getBoundingClientRect(), each);
    // the lists below come last, and the page gets longer or shorter without a jump
    all('.heap ~ *', w).forEach((e) => e.animate([{ opacity: 0 }, {}], { duration: 500, delay: end * 0.75, fill: 'backwards' }));
    if (Math.abs(w.offsetHeight - h) > 4)
      w.animate([{ height: h + 'px' }, { height: w.offsetHeight + 'px' }], { duration: end * 0.75, easing: 'ease-in-out' });
    return end;
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-v]');
    if (!b) return;
    const w = b.closest('.vw');
    swap(b.closest('section').id, b.dataset.v, true);
    w.querySelector('[data-v][aria-pressed="true"]').focus({ preventScroll: true });
  });
  // Hours and characters, by month and by year
  const timeSec = (W) => {
    const y = W.year,
      many = y === 'all',
      byM = (f) => Array.from({ length: 12 }, (_, m) => W.fin.filter((b) => +b.d.slice(5, 7) === m + 1).reduce((s, b) => s + f(b), 0)),
      fm = many ? [] : byM(() => 1),
      mon = (a, o) =>
        cols(
          a.map((v, m) => ({
            v,
            l: month(m + 1),
            x: en() ? month(m + 1) : m + 1,
            f: fm[m],
            go: W.months[m] > 0 && `ym="${y}-${m + 1}"`,
            ...o?.(v),
          })),
        ),
      to = (r) => r.y !== y && `yr="${r.y}"`,
      Y = YEARS.filter((r) => r.h >= 1),
      half = (h, sub, c) => `<div>${many ? '' : `<h3>${X(h)}</h3>`}<p class="sub">${sub}</p>${c}</div>`,
      two = (...a) => `<div class="${many ? '' : 'two'}">${a.filter(Boolean).join('')}</div>`;
    // WeRead's own yearly totals include web novels and leave out books the reader imported.
    // Once every finished book has its length, add those up instead
    const z = (b) => (latin(b) ? 0 : b.z),
      own = ys.every((k) => WR[k].fin.every((b) => b.z != null)),
      L = YEARS.map((r) => ({ ...r, w: own ? WR[r.y].fin.reduce((s, b) => s + z(b), 0) : r.w })).filter((r) => r.w),
      zm = !many && W.fin.some((b) => b.z) && W.fin.every((b) => b.z != null) && byM(z),
      big = (n, d) => {
        const x = n / (en() ? 1e6 : 1e4);
        return N(+x.toFixed(x < 10 ? d : x < 100 ? d - 1 : 0));
      },
      say = (v) => ({ s: v ? big(v, en() ? 2 : 1) : '', t: `${big(v, 2)} ${txt('万字')}` });
    const body = part('time', {
      小时: () =>
        two(
          !many && half('每月标题', X('每月说明'), mon(W.months)),
          half('历年标题', X('历年说明'), cols(Y.map((r) => ({ v: r.h, l: r.y, x: r.y, f: r.f, go: to(r) })))),
        ),
      多少字:
        L.length > 0 &&
        (() =>
          two(
            zm && half('每月字数', lines(X('每月字数说明'), !own && X('字数去网文')), mon(zm, say)),
            half(
              '历年字数',
              X(!own ? '字数说明' : S.web ? '不含英文书' : '字数去网文'),
              cols(L.map((r) => ({ v: r.w, l: r.y, x: r.y, go: to(r), ...say(r.w) }))),
            ),
          )),
    });
    return `<section id="time"><div class="in"><h2>${X(many ? '历年' : '每月和历年')}</h2>${body}</div></section>`;
  };
  // A column opens the books of its month, or its year
  const column = (e) => {
    const d = e.target.closest('#time .cols [role="button"]');
    if (!d || (e.key && e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    if (d.dataset.ym) return inMonth(...d.dataset.ym.split('-').map(Number));
    const top = $('time').getBoundingClientRect().top;
    $('ym').querySelector(`[data-y="${d.dataset.yr}"]`).click();
    scrollBy({ top: $('time').getBoundingClientRect().top - top, behavior: 'instant' }); // the sections above have another height now
    if (e.key) $('time').querySelector(`[data-yr]`)?.focus({ preventScroll: true });
  };
  document.addEventListener('click', column);
  document.addEventListener('keydown', column);
  // Stamps: one entry stamp per country. Provinces are the breakdown of the China stamp and stay folded under it
  const by1 = (l, k) => {
    const m = new Map();
    l.forEach((b) => {
      if (b[k]) m.set(b[k], [...(m.get(b[k]) || []), b]);
    });
    return [...m];
  };
  const pass = (fin, W) => {
    const G = by1(fin, 'g'),
      Q = by1(fin, 'p');
    const nx = next(W);
    if (!G.length) return nx && sec('next', 'pale', nx[0], nx[1], nx[2]);
    const btn =
      (k) =>
      ([n, l], i) =>
        `<button data-st="${k}" data-n="${E(n)}" style="--n:${i}" aria-label="${E(comma(txt(n), of('几本', l.length)))}">${Stamps.svg(n, l.length, l.find((b) => b.d)?.d, k === 'p', i)}</button>`;
    const cn = G.find((g) => g[0] === '中国'),
      un = cn ? cn[1].filter((b) => !b.p).length : 0,
      op = G.length < 3,
      lab = (o) => txt(o ? '收起省份' : '展开省份', { 省份数: Q.length });
    const cell = (g, i) =>
      g === cn && Q.length
        ? `<div class="cn">${btn('g')(g, i)}<button id="unf" style="--n:${i}" aria-expanded="${op}" aria-controls="fold">${E(lab(op))}</button></div><div class="fold" id="fold"${op ? '' : ' hidden'}><div class="stamps pv">${Q.map(btn('p')).join('')}</div>${un ? `<p>${X('省份没标', { 本数: un })}</p>` : ''}</div>`
        : btn('g')(g, i);
    return sec(
      'pass',
      'pass',
      X('印章标题'),
      X('印章说明'),
      `<div class="stamps">${G.map(cell).join('')}</div><details id="album"><summary>${X('印章册', { 国家数: Stamps.own.length })}</summary><div id="abody"></div></details>${nx ? `<details id="next"><summary>${nx[0]}</summary><p class="sub">${nx[1]}</p>${nx[2]}</details>` : ''}`,
    );
  };
  const notch = () => {
    const f = $('fold'),
      b = $('unf');
    if (f && !f.hidden) f.style.setProperty('--x', b.offsetLeft + b.offsetWidth / 2 - f.offsetLeft + 'px');
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('#unf');
    if (!b) return;
    const o = b.getAttribute('aria-expanded') !== 'true',
      f = $('fold'),
      P = all('[data-st]', f),
      { clipPath, marginBottom } = getComputedStyle(f),
      now = f.getAnimations().some((a) => a.id === 'roll') && { clipPath, marginBottom }; // clicked again halfway: from where it is
    b.setAttribute('aria-expanded', o);
    b.textContent = txt(o ? '收起省份' : '展开省份', { 省份数: P.length });
    [f, ...P].forEach((e) => e.getAnimations().forEach((a) => a.cancel()));
    f.dataset.own = 1;
    f.hidden = false;
    notch();
    if (calm) return (f.hidden = !o);
    // The sheet rolls out from under the stamp of China and what is below it makes room; then the provinces are stamped one by one
    const h = f.offsetHeight,
      shut = { clipPath: `inset(-12px -20px ${h}px)`, marginBottom: -h + 'px' },
      wide = { clipPath: 'inset(-12px -20px -20px)', marginBottom: getComputedStyle(f).marginBottom },
      roll = f.animate([now || (o ? shut : wide), o ? wide : shut], {
        id: 'roll',
        duration: o ? 620 : 420,
        easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
      });
    if (!o) return (roll.onfinish = () => (f.hidden = true));
    P.forEach((e, i) =>
      e.animate(
        [
          { opacity: 0, scale: 1.5 },
          { opacity: 1, scale: 0.95, offset: 0.46 },
          { scale: 1.02, offset: 0.62 },
          { opacity: 1, scale: 1 },
        ],
        { duration: 420, delay: 360 + i * Math.min(110, 1800 / P.length), fill: 'backwards' },
      ),
    );
  });
  addEventListener('resize', notch);
  document.addEventListener(
    'toggle',
    (e) => {
      if (e.target.id !== 'album' || !e.target.open || $('abody').innerHTML) return;
      const on = Object.fromEntries(by1(FIN, 'g').map(([n, l]) => [n, l]));
      $('abody').innerHTML = Object.entries(Stamps.INK)
        .map(([c, k]) => {
          const l = Stamps.own.filter((n) => Stamps.continent(n) === c),
            a = l.concat(Object.keys(on).filter((n) => Stamps.continent(n) === c && !Stamps.has(n)));
          return `<h3 class="ah" style="--c:var(--${k})"><i></i>${X(c)}<small>${a.filter((n) => on[n]).length} / ${a.length}</small></h3><div class="album">${a.map((n, i) => `<span class="${on[n] ? 'y' : ''}" ${tip(txt(n), on[n] ? of('几本', on[n].length) : txt('还没点亮'))}>${Stamps.svg(n, on[n]?.length || 0, on[n]?.find((b) => b.d)?.d || '', 0, i)}</span>`).join('')}</div>`;
        })
        .join('');
    },
    true,
  );
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-st]');
    if (b)
      group(
        b.dataset.st,
        b.dataset.n,
        FIN.filter((x) => x[b.dataset.st] === b.dataset.n),
      );
  });
  Atlas.onPaint((g, p) =>
    document.querySelectorAll('[data-st]').forEach((b) => b.toggleAttribute('data-off', !(b.dataset.st === 'g' ? g : p)[b.dataset.n])),
  );
  // Length and pace. WeRead counts the letters of an English book, so those are kept apart.
  // shortcut: comics are known by WeRead's category or by under 100 characters a minute; a flag set by hand if that ever misses one
  const latin = (b) => /[a-z]/i.test(b.zt ?? b.t) && !/[\u3040-\u9fff]/.test(b.zt ?? b.t),
    comic = (b) => b.c === '漫画' || (b.m && b.z / b.m < 100),
    // Nobody reads 2000 characters a minute: those books were mostly read where WeRead did not count the time
    pace = (b) => (b.z && b.m >= 30 && b.z / b.m < 2000 && !comic(b) ? Math.round(b.z / b.m) : 0),
    chars = (b, n) =>
      of(latin(b) ? '几字母' : '几字', n < 1e4 ? N(n) : en() ? N(Math.round(n / 1e3) * 1e3) : +(n / 1e4).toFixed(1) + ' 万').replace(
        '万 ',
        '万',
      );
  // How many notes a book has, in steps
  const tight = (s) => s.replace(/([\u4e00-\u9fff]) (?=[\u4e00-\u9fff])/g, '$1'),
    NUM = [1, 25, 50, 100],
    notesIn = (n) => (NUM.findIndex((x) => n < x) + 5) % 5,
    noteSteps = () => [
      txt('没有'),
      ...NUM.slice(1).map((v, i) => `${NUM[i]}–${of('几条', v - 1)}`),
      tight(txt('以上', { n: of('几条', 100) })),
    ];
  // Finished books, one cover each, stacked by month, hours, length and so on.
  // of = the books a view can place, l = the labels, at = which one a book belongs to, v and s = its value as a number and in words
  const heaps = (W, fin) => {
    const many = W.year === 'all',
      at = (e, v) => (e.findIndex((x) => v < x) + e.length + 1) % (e.length + 1),
      // Labels for the steps between the edges e: f writes a value with its unit, g without
      steps = (e, f, g) =>
        [txt('不到', { n: f(e[0]) }), ...e.slice(1).map((v, i) => `${g(e[i])}–${f(v)}`), txt('以上', { n: f(e.at(-1)) })].map(tight),
      zh = fin.filter((b) => !latin(b)),
      eng = fin.filter((b) => latin(b) && b.z),
      top = (l, v, s) =>
        `<div class="tops">${[...l]
          .sort((a, b) => v(b) - v(a))
          .slice(0, 6)
          .map((b) => `<button data-b="${b.i}"><span>${E(b.t)}</span><em>${s(b)}</em></button>`)
          .join('')}</div>`,
      also = (v, s) => (l) => (l.length ? `<h3>${X('英文书')}</h3>${top(l, v, s)}` : '');
    const Y = many ? ys.filter((y) => fin.some((b) => b.y === y)).reverse() : [],
      hrs = [60, 120, 240, 360, 480],
      len = [5e4, 1e5, 2e5, 3e5, 4e5],
      gap = [8, 31, 365],
      wan = (n) => (en() ? n / 1e3 : n / 1e4),
      fast = zh.filter(pace),
      step = (b) => Math.min(10, Math.floor(pace(b) / 100)), // one for every 100 characters a minute; everything from 1000 up shares the last
      lo = Math.min(...fast.map(step)),
      hi = Math.max(...fast.map(step)),
      sum = (k) => fast.reduce((s, b) => s + b[k], 0),
      long = (b) => dno(b.d) - dno(b.s),
      kinds = by1(fin, 'c')
        .sort((a, b) => b[1].length - a[1].length)
        .map((e) => e[0]),
      kept = kinds.filter((k) => k !== '其他').slice(0, kinds.length > 9 ? 8 : 9),
      other = fin.some((b) => !kept.includes(b.c));
    const R = {
      年份: many && { l: Y, at: (b) => Y.indexOf(b.y) },
      月份: !many && {
        l: [...Array.from({ length: 12 }, (_, m) => month(m + 1)), ...(fin.some((b) => !b.d) ? [txt('没有日期')] : [])],
        at: (b) => (b.d ? b.d.slice(5, 7) - 1 : 12),
      },
      花的时间: {
        of: fin.filter((b) => b.m),
        no: fin.filter((b) => !b.m),
        l: steps(
          hrs,
          (m) => of('几小时', m / 60),
          (m) => m / 60,
        ),
        at: (b) => at(hrs, b.m),
        v: (b) => b.m,
        s: (b) => of('几小时', (b.m / 60).toFixed(1)),
      },
      字数: {
        of: zh.filter((b) => b.z),
        no: zh.filter((b) => b.z == null),
        l: steps(len, (n) => wan(n) + (en() ? 'k' : ' 万'), wan),
        at: (b) => at(len, b.z),
        v: (b) => b.z,
        s: (b) => chars(b, b.z),
        also: also(
          (b) => b.z,
          (b) => chars(b, b.z),
        )(eng),
      },
      速度标题: {
        of: fast,
        no: zh.filter((b) => b.z == null),
        l: fast.length
          ? Array.from({ length: hi - lo + 1 }, (_, i) =>
              i + lo > 9 ? txt('以上', { n: N(1000) }) : `${(i + lo) * 100}–${(i + lo + 1) * 100}`,
            )
          : [],
        at: (b) => step(b) - lo,
        v: pace,
        s: (b) => chars(b, pace(b)),
        say: fast.length && X('速度说明', { 字数: N(Math.round(sum('z') / sum('m'))) }),
        also: also(pace, (b) => chars(b, pace(b)))(eng.filter(pace)),
      },
      划线标题: {
        l: noteSteps(),
        at: (b) => notesIn(b.n + b.r),
        v: (b) => b.n + b.r,
        s: (b) => of('几条', b.n + b.r),
      },
      翻开标题: {
        of: fin.filter((b) => b.s && b.d >= b.s),
        no: fin.filter((b) => !(b.s && b.d >= b.s)),
        l: ['七天', '三十天', '一年', '一年以上'].map((k) => txt(k)),
        at: (b) => at(gap, long(b)),
        v: long,
        s: (b) => (long(b) < 31 ? of('几天', long(b) + 1) : ago(long(b))),
      },
      分类: {
        l: [...kept.map((k) => txt(k)), ...(other ? [txt('其他')] : [])],
        at: (b) => (kept.includes(b.c) ? kept.indexOf(b.c) : kept.length),
        also: W.cats?.length
          ? `<h3>${X('分类标题')}</h3><div class="tops">${W.cats
              .slice(0, 9)
              .map((c) => `<div><span>${E(comma(txt(c[0]), of('几本', c[2])))}</span><em>${of('几小时', c[1])}</em></div>`)
              .join('')}</div>`
          : '',
      },
    };
    const show = (q) => () => {
      const g = q.l.map(() => []);
      [...(q.of || fin)].sort((a, b) => (q.v ? q.v(b) - q.v(a) : 0)).forEach((b) => g[q.at(b)].push(b));
      const say = lines(q.say, q.no?.length && X('缺数据', { 本数: q.no.length }));
      return `<div class="heap">${g
        .map(
          (l, i) =>
            `<div class="bin${l.length ? '' : ' nil'}"><b>${E(q.l[i])}<small>${l.length ? of('几本', l.length) : '&nbsp;'}</small></b><p>${l.map((b) => `<button data-b="${b.i}" aria-label="${E(b.t)}" ${tip(b.t, q.s ? q.s(b) : b.d ? full(b.d) : txt('没有日期'))}>${cv(b)}</button>`).join('')}</p></div>`,
        )
        .join('')}</div>${say ? `<p class="sub">${say}</p>` : ''}${q.v ? top(q.of || fin, q.v, q.s) : ''}${q.also || ''}`;
    };
    // A view needs three books, and is left out while more than a third still lack what it shows
    const on = Object.entries(R).filter(([, q]) => q && (!q.v || (q.of || fin).length > 2) && !(q.no?.length > fin.length / 3));
    stacks = on.map(([, q]) =>
      (q.of || fin).reduce(
        (g, b) => (g[q.at(b)]++, g),
        q.l.map(() => 0),
      ),
    );
    return part('fin', Object.fromEntries(on.map(([k, q]) => [k, show(q)])));
  };
  // One size of cover and one height for all views, so that the shelf stays where it is when the view changes. A view with
  // a stack that would be too high at equal widths gives fuller stacks more room
  let stacks = []; // how many books stand in each stack, for every view
  const fit = () => {
    const h = document.querySelector('.heap');
    if (!h) return;
    const W = h.clientWidth,
      same = (g) => g.map(() => 1),
      more = (g) => g.map((n) => Math.max(1.6, Math.sqrt(n))),
      high = (g, f, c) => {
        const all = f.reduce((a, b) => a + b);
        return Math.max(...g.map((n, i) => Math.ceil(n / Math.max(1, Math.floor(((W * f[i]) / all - 4) / (c + 4)))) * (c * 1.44 + 2)));
      };
    let c, H;
    for (c of [58, 54, 50, 46, 42]) {
      H = Math.ceil(Math.max(...stacks.map((g) => Math.min(high(g, same(g), c), high(g, more(g), c)))));
      if (H <= 400) break;
    }
    const g = [...h.children].map((b) => b.querySelectorAll('button').length);
    h.style.setProperty('--cw', c + 'px');
    h.style.gridTemplateRows = H + 'px auto';
    h.style.gridTemplateColumns =
      high(g, same(g), c) <= H
        ? ''
        : more(g)
            .map((f) => `minmax(0, ${f}fr)`)
            .join(' ');
  };
  addEventListener('resize', fit);
  const books = (W, fin) => {
    const y = W.year,
      out = [];
    if (!fin.length) return out;
    out.push(chap('what', '第三章'));
    out.push(sec('fin', '', X('读完标题', { 本数: fin.length }), W.unknown && X('查不到书名', { 本数: W.unknown }), heaps(W, fin)));
    const T = noted(fin);
    if (T.length >= (FEW ? 1 : 3)) {
      py = y;
      picks = chosen(T, store.get('wr-pick-' + y, []));
      out.push(
        sec(
          'pick',
          'pale',
          X('划线标题'),
          X('划线说明'),
          `<div class="pick">${picks.map((p, j) => `<article id="pk${j}" data-pk="${j}"><div class="hd"><div class="cvw"></div><div><select aria-label="${X('换一本书')}">${T.map((b) => `<option value="${b.i}">${E(b.t)}</option>`).join('')}</select><p class="sm"></p></div></div><div class="seg2" role="group" aria-label="${X('划线标题')}"><button data-k="t">${X('想法')}</button><button data-k="h">${X('划线')}</button></div><div class="tx"></div><div class="ft"><button data-go="-1" aria-label="${X('上一条')}">←</button><button data-go="1" aria-label="${X('下一条')}">→</button><span></span>${FEW ? '' : `<button data-all="1">${X('全部列出')}</button>`}</div></article>`).join('')}</div>`,
        ),
      );
    }
    out.push(spanSec(W, fin));
    if (W.road?.length)
      out.push(
        sec(
          'road',
          '',
          X('在读标题', { 本数: W.road.length }),
          lines(X('在读说明', { 从: S.road, 到: S.fin > 100 ? 100 : S.fin }), W.np && X('在读缺进度', { 本数: W.np })),
          `<div class="far">${W.road
            .map(
              (b, n) =>
                `<button data-b="${b.i}" style="--p:${b.pg}%;--n:${n}">${upto(b)}<b>${b.pg}%</b><span class="nm">${E(b.t)}</span></button>`,
            )
            .join('')}</div>`,
        ),
      );
    return out;
  };
  // A cover has its colour up to where the reading has got (--p)
  const upto = (b) => `<span class="pr">${['dim', 'up'].map((c) => cv(b).replace('class="cv', `class="${c} cv`)).join('')}</span>`;
  // Rows of about the same length, whatever the number of books and the width
  const even = (D = document) => {
    const g = D.querySelector('.far');
    if (!g) return;
    const n = g.children.length,
      most = Math.max(1, Math.floor((g.clientWidth + 16) / 80));
    g.style.setProperty('--c', Math.max(Math.ceil(n / Math.ceil(n / most)), Math.min(4, most)));
  };
  addEventListener('resize', () => even());
  // This year day by day: every book on its own line, with a dot on the day it was finished
  const paraView = (W, fin) => {
    const y = W.year,
      G = fin
        .concat(W.road || [])
        .filter((b) => b.w.length)
        .map((b) => ({ ...b, x0: b.w[0][0], x1: b.w.at(-1)[0] }))
        .sort((a, b) => a.x0 - b.x0);
    if (y === 'all' || G.length < 4) return;
    let mx = 0,
      md0 = 0;
    for (let d = 1; d <= 366; d++) {
      const n = G.filter((b) => b.x0 <= d && b.x1 >= d).length;
      if (n > mx) {
        mx = n;
        md0 = d;
      }
    }
    const nth = (n) => {
        const d = new Date(y, 0, n);
        return md(`${y}-${String(d.getMonth() + 1).padStart(2, 0)}-${String(d.getDate()).padStart(2, 0)}`);
      },
      L = y % 4 ? 365 : 366;
    return () =>
      `<p class="sub">${X('同时说明', { 日期: nth(md0), 最多: mx, 本数: G.length })}</p><div class="gant"><div><div class="gh"><span></span><div>${Array.from({ length: 12 }, (_, m) => `<span>${en() ? month(m + 1) : m + 1 + '<em> 月</em>'}</span>`).join('')}</div></div>${G.map((b) => `<button class="gr" data-b="${b.i}"><span>${E(b.t)}</span><span class="ln"><u style="left:${((b.x0 - 1) / L) * 100}%;width:${((b.x1 - b.x0 + 1) / L) * 100}%"></u>${b.w.map((w) => `<i style="left:${((w[0] - 1) / L) * 100}%;width:${100 / L}%" ${tip(hm(w[1]), nth(w[0]))}></i>`).join('')}${b.d && b.pg == null ? `<b style="left:${((doy(b.d) + 0.5) / L) * 100}%"></b>` : ''}</span></button>`).join('')}</div></div>`;
  };
  // Books that took more than a year, a timeline each
  const dno = (s) => Date.UTC(+s.slice(0, 4), s.slice(5, 7) - 1, +s.slice(8)) / 864e5,
    ago = (n) => {
      const y = Math.floor(n / 365.25),
        m = Math.floor((n - y * 365.25) / 30.44);
      return [y && of('几年', y), m && of('几个月', m)].filter(Boolean).join(' ');
    };
  const longView = (fin) => {
    const big = fin
      .filter((b) => b.s && b.d >= b.s)
      .map((b) => ({ ...b, n: dno(b.d) - dno(b.s) }))
      .filter((b) => b.n >= 365)
      .sort((a, b) => a.s.localeCompare(b.s));
    if (!big.length) return;
    const y0 = +big[0].s.slice(0, 4),
      y1 = Math.max(...big.map((b) => +b.d.slice(0, 4))),
      Y = Array.from({ length: y1 - y0 + 1 }, (_, i) => y0 + i),
      o = dno(y0 + '-01-01'),
      N = dno(y1 + 1 + '-01-01') - o,
      x = (d) => ((d - o) / N) * 100,
      grid = Y.map((y) => `<s style="left:${x(dno(y + '-01-01'))}%"></s>`).join('');
    const runs = (b) =>
        b.ds
          .reduce((r, d) => {
            const l = r.at(-1);
            l && l[0] + l[1] === d ? l[1]++ : r.push([d, 1]);
            return r;
          }, [])
          .filter((r) => r[0] <= b.n),
      dt = (n) => md(new Date(n * 864e5).toISOString().slice(0, 10));
    const rows = big
      .map((b, i) => {
        const s = dno(b.s);
        return `<button class="sr" data-b="${b.i}" style="--n:${i}">${cv(b)}<span class="nm"><strong>${E(b.t)}</strong><small>${X('跨度', { 时间: ago(b.n), 天数: b.q || b.ds.length }).replace(/[^，,]+[，,]?\s*/g, '<span>$&</span>')}</small></span><span class="tk">${grid}<u style="left:${x(s)}%;width:${(b.n / N) * 100}%"></u>${runs(
          b,
        )
          .map(
            (r) =>
              `<i style="left:${x(s + r[0])}%;width:${(r[1] / N) * 100}%" ${tip(of('几天', r[1]), r[1] > 1 ? txt('从到', { 从: dt(s + r[0]), 到: dt(s + r[0] + r[1] - 1) }) : dt(s + r[0]))}></i>`,
          )
          .join('')}<b style="left:${x(s)}%" ${tip(txt('翻开'), full(b.s))}></b></span></button>`;
      })
      .join('');
    return () =>
      `<p class="sub">${X('翻开说明')}</p><div class="sp"><div class="sr yx" aria-hidden="true"><span></span><span></span><span class="tk">${Y.map((y) => `<em style="left:${x(dno(y + '-01-01'))}%">${y}</em>`).join('')}</span></div>${rows}</div>`;
  };
  const spanSec = (W, fin) => {
    const body = part('span', { 跨年: longView(fin), 这一年: paraView(W, fin) });
    return body && sec('span', '', X('翻开标题'), '', body);
  };
  // Authors: the books of anyone read twice or more stand together on a shelf, faded those of earlier years
  const authorSec = (y, fin) => {
    const many = y === 'all',
      m = {};
    [...ys]
      .reverse()
      .filter((k) => many || k <= y)
      .forEach((k) =>
        WR[k].fin.forEach((b) => {
          if (!b.an) return;
          const a = (m[b.ak] ??= { n: '', b: new Map() });
          a.n = b.an.replace(/\s*[•．・]\s*/g, '·');
          a.b.set(b.i, [b, k]);
        }),
      );
    const on = new Set(fin.map((b) => b.ak)),
      L = Object.entries(m)
        .filter((e) => on.has(e[0]))
        .map(([, a]) => ({ n: a.n, b: [...a.b.values()] })),
      A = L.filter((a) => a.b.length > 1).sort(
        (p, q) => q.b.length - p.b.length || q.b.filter((b) => b[1] === y).length - p.b.filter((b) => b[1] === y).length,
      ),
      one = L.filter((a) => a.b.length === 1).map((a) => a.n),
      old = A.reduce((n, a) => n + a.b.filter((b) => !many && b[1] !== y).length, 0),
      now = A.reduce((n, a) => n + a.b.length, 0) - old,
      step = Math.min(38, 1200 / old || 0),
      down = Math.min(85, 2600 / now || 0),
      from = old * step + 250;
    let i = 0,
      j = 0;
    if (!L.length) return '';
    const rest = one.length
      ? `<p class="sub wide" style="--w:${A.length ? from + now * down + 600 : 0}ms">${one.length > 40 ? X('作者其余多年', { 人数: one.length }) : X('作者其余', { 人数: one.length, 名字: listed(one) })}</p>`
      : '';
    return sec(
      'au',
      'pale',
      X('作者标题'),
      old ? X('作者说明') : '',
      // first the earlier years stand there, then those of this year come down
      (A.length
        ? `<div class="aus" style="--a:${step}ms;--b:${from}ms;--c:${down}ms">${A.map(
            (a) =>
              `<div class="ar"><p>${a.b
                .map(([b, k]) => {
                  const was = !many && k !== y;
                  return `<button data-b="${b.i}"${was ? ' class="was"' : ''} style="--n:${was ? i++ : j++}" aria-label="${E(b.t)}, ${k}" ${tip(b.t, k)}>${cv(b)}</button>`;
                })
                .join(
                  '',
                )}</p><h3 style="--n:${i}">${E(a.n).replaceAll('·', '\u2060·<wbr>')}<small style="--n:${j}">${of('几本', a.b.length)}</small></h3></div>`,
          ).join('')}<i></i></div>`
        : '') + rest,
    );
  };
  // On this day: what was read and written on the same date in earlier years
  const RANK = { 在读: 0, 写了想法: 1, 画了线: 1, 翻开: 2, 读完: 3 },
    iso = (d) => new Date(d * 864e5).toISOString().slice(0, 10);
  let day = new Date(),
    past = []; // earlier years with any record, latest first: each has its row whatever the day
  const index = () => {
    IDX = {};
    const at = (d) => {
        const k = (IDX[d.slice(5)] ??= {});
        return (k[d.slice(0, 4)] ??= { m: 0, b: {}, t: [], h: [] });
      },
      put = (d, b, k) => {
        if (!d) return;
        const o = at(d).b;
        if (!(b.i in o) || RANK[k] > RANK[o[b.i]]) o[b.i] = k;
      };
    ys.forEach((y) =>
      RAW[y].days.forEach(([d, m]) => {
        if (m) at(d).m = m;
      }),
    );
    Object.values(ALL).forEach((b) => {
      if (!b.ds) return;
      const s = b.s && dno(b.s);
      b.ds.forEach((n) => put(iso(s + n), b, '在读'));
      b.hl.forEach((t, j) => {
        if (b.hd[j]) {
          put(b.hd[j], b, '画了线');
          at(b.hd[j]).h.push([b, t]);
        }
      });
      b.th.forEach((t) => {
        put(t.d, b, '写了想法');
        at(t.d).t.push([b, t]);
      });
      put(b.s, b, '翻开');
      if (b.pg == null) put(b.d, b, '读完');
    });
    past = [...new Set(Object.values(IDX).flatMap(Object.keys))].filter((y) => +y < new Date().getFullYear()).sort().reverse(); // prettier-ignore
  };
  const daySec = () =>
    sec(
      'day',
      'pale',
      X('那年标题'),
      '',
      `<div class="oday"><div class="leaf" id="leaf"><div class="bind"></div></div><div class="dn"><button data-dn="-1" aria-label="${X('前一天')}">←</button><button id="dp" popovertarget="days" aria-label="${X('选日子')}"><b id="dd" aria-live="polite"></b></button><button data-dn="1" aria-label="${X('后一天')}">→</button><button data-dn="0" id="d0">${X('回到今天')}</button><button id="d1" aria-label="${X('下一条')}"></button></div><div class="yrs" id="ty"></div></div><div class="dc" id="days" popover></div>`,
    );
  const dkey = (m, d) => `${m + 1}`.padStart(2, '0') + '-' + `${d}`.padStart(2, '0');
  // Date picker: one month at a time; its name opens the twelve months. Dots: a book was finished in an earlier year.
  // No weekdays, since they differ from year to year. 2024 is only there for its February 29
  let dayAt = new Date(),
    pickM = false;
  const arrow = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const drawDates = (focus) => {
    const now = new Date(),
      m = dayAt.getMonth(),
      turn = (n, k, d) => `<button data-dm="${n}" aria-label="${X(k)}"${pickM ? ' hidden' : ''}>${arrow(d)}</button>`;
    $('days').innerHTML =
      `<div class="mh">${turn(-1, '上个月', 'm15 5-7 7 7 7')}<button data-dt aria-expanded="${pickM}">${pickM ? X('选月份') : month(m + 1)}${arrow('m6 9 6 6 6-6')}</button>${turn(1, '下个月', 'm9 5 7 7-7 7')}</div>${
        pickM
          ? `<div class="ms">${Array.from({ length: 12 }, (_, i) => `<button data-mo="${i}" aria-pressed="${i === m}">${month(i + 1)}</button>`).join('')}</div>`
          : `<div class="ds">${Array.from({ length: new Date(2024, m + 1, 0).getDate() }, (_, i) => {
              const k = dkey(m, i + 1),
                f = past.some((y) => Object.values(IDX[k]?.[y]?.b || {}).includes('读完')),
                on = m === day.getMonth() && i + 1 === day.getDate(),
                td = m === now.getMonth() && i + 1 === now.getDate();
              return `<button data-dd="${i + 1}" tabindex="${i + 1 === dayAt.getDate() ? 0 : -1}" class="${f ? 'f' : ''}${td ? ' td' : ''}" aria-pressed="${on}" aria-label="${E(comma(md('0000-' + k), f && txt('日历读完')))}">${i + 1}</button>`;
            }).join('')}</div>`
      }<div class="mf"><span><i></i>${X('日历读完')}</span><button data-dn="0">${X('回到今天')}</button></div>`;
    if (focus) $('days').querySelector(focus)?.focus({ preventScroll: true });
  };
  // Moves the focused day, or turns the month and keeps the day where it can
  const turnTo = (d, m = 0) => {
    const y = 2024,
      t = new Date(y, dayAt.getMonth() + m, 1),
      last = new Date(y, t.getMonth() + 1, 0).getDate();
    dayAt = m ? new Date(y, t.getMonth(), Math.min(dayAt.getDate(), last)) : new Date(y, dayAt.getMonth(), dayAt.getDate() + d);
  };
  document.addEventListener('keydown', (e) => {
    if (!e.target.closest('#days [data-dd]')) return;
    const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key],
      m = { PageUp: -1, PageDown: 1 }[e.key];
    if (!d && !m) return;
    e.preventDefault();
    turnTo(d, m);
    drawDates('[tabindex="0"]');
  });
  // "beforetoggle" does not bubble, hence the capture
  document.addEventListener(
    'beforetoggle',
    (e) => {
      if (e.target.id !== 'days' || e.newState !== 'open') return;
      const r = $('dp').getBoundingClientRect(),
        z = +$('day').querySelector('.in').style.zoom || 1, // enlarged with its section when presenting
        w = Math.min(336, innerWidth - 32);
      dayAt = new Date(day);
      pickM = false;
      drawDates();
      e.target.style.cssText = `width:${w}px;left:${Math.max(16, Math.min(r.left, innerWidth - w * z - 16)) / z}px;top:${(r.bottom + scrollY + 8) / z}px`;
    },
    true,
  );
  document.addEventListener(
    'toggle',
    (e) => {
      if (e.target.id !== 'days' || e.newState !== 'open') return;
      e.target.querySelector('[tabindex="0"]').focus({ preventScroll: true });
      const over = e.target.getBoundingClientRect().bottom + 12 - innerHeight;
      if (over > 0) scrollBy({ top: over, behavior: calm ? 'auto' : 'smooth' });
    },
    true,
  );
  // The sheet carries the date and something written or marked that day; beside it a row for every earlier year.
  // The board has the same size for every date, so nothing moves while turning
  let said = [],
    ti = 0;
  const sheetOf = () => {
    const [b, t, y] = said[ti] || [],
      now = new Date(),
      cl = (n, h, c = '') => `<span class="cl${c}" style="--l:${n}">${h}</span>`;
    return `<div class="pg"><div class="mo"><span>${month(day.getMonth() + 1)}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v14H4zM4 10.5h16M8 3.5V7m8-3.5V7"/></svg></span></div><div class="num">${day.getDate()}</div><div class="td">${day.getMonth() === now.getMonth() && day.getDate() === now.getDate() ? X('今天') : ''}</div>${b ? `<button class="ex" data-b="${b.i}">${t.q ? cl(t.c ? 3 : 5, `<q>${E(short(t.q))}</q>`) : ''}${t.c ? cl(t.q ? 2 : 5, E(t.c), ' say') : ''}</button><div class="src"><span>${E(comma(b.t, y))}</span></div>` : ''}</div>`;
  };
  const drawDay = (d) => {
    if (!IDX) index();
    const k = dkey(day.getMonth(), day.getDate()),
      v = IDX[k] || {},
      n0 = new Date(),
      l = (x) => Math.abs((x[1].c || '').length - 60);
    said = past.flatMap(
      (y) =>
      !v[y] ? [] : v[y].t.length ? [...v[y].t].sort((a, c) => l(a) - l(c)).map(([b, t]) => [b, t, y]) : v[y].h.slice(0, 1).map(([b, q]) => [b, { q }, y]), // prettier-ignore
    );
    ti = 0;
    $('dd').textContent = md('0000-' + k);
    $('d0').hidden = day.getMonth() === n0.getMonth() && day.getDate() === n0.getDate();
    $('ty').innerHTML =
      past
        .map((y) => {
          const { m = 0, b = {} } = v[y] || {},
            B = Object.entries(b).sort((a, c) => RANK[c[1]] - RANK[a[1]]),
            f = B.some((x) => x[1] === '读完');
          return `<div class="y1${v[y] ? '' : ' none'}"><b>${y}</b><i class="${!m ? 'off' : f ? 'f' : ''}" style="--p:${P4[lv(m)]}"></i><small>${m ? X('那年时长', { 时长: hm(m) }) : ''}</small><div class="bks${B.length > 3 ? ' many' : ''}">${B.map(([i, g]) => `<button data-b="${i}" aria-label="${E(comma(ALL[i].t, txt(g)))}" ${tip(ALL[i].t, txt(g))}>${cv(ALL[i])}<span class="nm">${E(ALL[i].t)}<em>${X(g)}</em></span></button>`).join('')}</div></div>`;
        })
        .join('') || `<p class="sub">${X('那年没有')}</p>`;
    const old = all('.pg', $('leaf'));
    $('leaf').insertAdjacentHTML('beforeend', sheetOf());
    more();
    if (!d || calm) return old.forEach((e) => e.remove());
    // forward: the old sheet is lifted off; back: the earlier one comes down again
    const on = d > 0 ? old[0] : $('leaf').lastChild,
      f = [{ transform: 'rotateX(0)' }, { transform: 'rotateX(88deg)', opacity: 0.3 }];
    on.style.zIndex = 2;
    on.animate(d > 0 ? f : f.reverse(), {
      duration: 340,
      easing: d > 0 ? 'cubic-bezier(.45, 0, .9, .55)' : 'cubic-bezier(.1, .6, .3, 1)',
    }).onfinish = () => {
      old.forEach((e) => e.remove());
      on.style.zIndex = '';
    };
    all('.y1 > :not(b)').forEach((e) => e.animate([{ opacity: 0 }, {}], 300));
  };
  const more = () => {
    $('d1').hidden = said.length < 2;
    $('d1').textContent = `${ti + 1} / ${said.length} →`;
  };
  document.addEventListener('click', (e) => {
    const n = e.target.closest('[data-dn]'),
      dm = e.target.closest('[data-dm]'),
      dt = e.target.closest('[data-dt]'),
      mo = e.target.closest('[data-mo]'),
      dd = e.target.closest('[data-dd]');
    if (dm) {
      turnTo(0, +dm.dataset.dm);
      drawDates(`[data-dm="${dm.dataset.dm}"]`);
    }
    if (dt) {
      pickM = !pickM;
      drawDates(pickM ? '[aria-pressed="true"]' : '[data-dt]');
    }
    if (mo) {
      pickM = false;
      turnTo(0, mo.dataset.mo - dayAt.getMonth());
      drawDates('[tabindex="0"]');
    }
    if (dd) {
      const k = dkey(day.getMonth(), day.getDate());
      day = new Date(2024, dayAt.getMonth(), +dd.dataset.dd);
      $('days').hidePopover();
      drawDay(dkey(day.getMonth(), day.getDate()).localeCompare(k));
    }
    if (n) {
      if (n.dataset.dn === '0') {
        day = new Date();
        $('days').hidePopover();
      } else day.setDate(day.getDate() + +n.dataset.dn);
      drawDay(+n.dataset.dn || 1);
    }
    if (e.target.id === 'd1') {
      ti = (ti + 1) % said.length;
      $('leaf').lastChild.outerHTML = sheetOf();
      more();
    }
  });
  const next = (W) => {
    if (W.year !== 'all' && W.year < ys[0]) return null;
    const done = new Set(
        SHELF.filter((b) => b.st === 3)
          .concat(ys.flatMap((y) => WR[y].fin))
          .map((b) => b.g),
      ),
      m = {};
    SHELF.forEach((b) => {
      if (b.g && !done.has(b.g)) (m[b.g] ??= []).push(b);
    });
    const a = Object.entries(m).sort((x, y) => y[1].length - x[1].length);
    return (
      a.length && [
        X('还没点亮标题', { 国家数: a.length }),
        lines(X('还没点亮说明'), a.length > 8 && X('还没点亮其余', { 国家: listed(a.slice(8).map((x) => txt(x[0]))) })),
        `<div class="next">${a
          .slice(0, 8)
          .map(
            ([g, l]) =>
              `<div><h3>${X(g)}</h3><div class="wall">${l
                .slice(0, 8)
                .map((b) => `<button data-b="${b.i}" aria-label="${E(b.t)}" ${tip(b.t, b.a)}>${cv(b)}</button>`)
                .join('')}</div></div>`,
          )
          .join('')}</div>`,
      ]
    );
  };
  const after = (W) => {
    if ($('day')) drawDay();
    if ($('pk0')) picks.forEach((_, j) => drawPick(j));
  };
  // The year to open with: the last one looked at, or the latest. Never one without finished books, as the new year is in January
  const newest = () => ys.find((y) => WR[y].fin.length) || ys[0];
  const start = () => {
    const y = store.get('wr-year');
    return y === 'all' || WR[y]?.fin.length ? y : newest();
  };
  let cur = start(),
    opened, // the year whose covers have been turned over
    remap; // puts the map back to the whole year
  const show = (y) => {
    cur = y;
    store.set('wr-year', y);
    if (!PAGE.includes('year')) return;
    yearBar();
    const all = ys.flatMap((k) => WR[k].fin).sort((a, b) => (a.d || a.y + '-12-31').localeCompare(b.d || b.y + '-12-31')),
      nx = ys[0] + 1,
      W =
        y === 'all'
          ? { year: 'all', fin: all, unknown: ys.reduce((s, k) => s + WR[k].unknown, 0) }
          : y === nx
            ? { year: y, fin: [] }
            : WR[y],
      fin = W.fin,
      gs = new Set(fin.map((b) => b.g).filter(Boolean)).size;
    const n = y === 'all' ? fin.length : tot(W);
    const nd = fin.filter((b) => !b.d).length;
    FIN = fin;
    const op = y === nx || (y !== 'all' && fin.length > 0),
      t2 = gs ? txt('标题第二行', { 国家数: gs }) : '';
    $('open').hidden = !op;
    if (op) {
      $('yy').innerHTML = digits(y, fin);
      $('yy').setAttribute('aria-label', y);
      Themes.small();
      title = (u = 1) => {
        const k = Math.round(n * u),
          t = y === nx ? '' : E(txt('开场', { 年: y, 本数: k }));
        $('h1').innerHTML = u < 1 ? t.replace(RegExp(`\\b${k}\\b`), `<span style="min-width:${String(n).length}ch">${k}</span>`) : t;
      };
      title();
      if (opened !== y) turn();
    }
    opened = y;
    $('h2').textContent =
      y === nx
        ? txt('没有读完的书')
        : op
          ? t2
          : (y === 'all' ? txt('多年标题', { 起: ys.at(-1), 止: ys[0], 本数: n }) : txt('标题', { 年: y, 本数: n })) +
            (t2 ? '\n' + t2 : '');
    $('hs').textContent =
      y === nx
        ? ''
        : [
            fin.length && txt('标题旁边'),
            W.unknown && y !== 'all' && txt('查不到书名', { 本数: W.unknown }),
            nd && txt('缺读完日期', { 本数: nd }),
          ]
            .filter(Boolean)
            .join(en() ? ' ' : '');
    const before = ys
      .filter((k) => y !== 'all' && k < y)
      .flatMap((k) => WR[k].fin.map((b) => b.g))
      .filter(Boolean);
    remap = () =>
      Atlas.load(fin, {
        from: y === 'all' ? ys.at(-1) + '-01-01' : y + '-01-01',
        to: y === 'all' ? ys[0] + '-12-31' : y + '-12-31',
        past: before,
        many: y === 'all' ? ys.slice().reverse() : null,
        cv,
      });
    remap();
    if (y === nx) draw([pass(fin, W)]);
    else if (y === 'all') {
      draw([pass(fin, W), authorSec(y, fin), chap('when', '第二章'), timeSec(W), ...books(W, fin), daySec()]);
      after(W);
    } else year(W);
    notch();
  };
  // The year in the middle of the header: arrows to the years beside it, and a pop-up with all of them
  const yearBar = () => {
    const line = [...ys].reverse().concat(ys[0] + 1),
      k = line.indexOf(cur),
      name = (y) => (y === 'all' ? txt('全部年份') : y),
      sum = (y) =>
        y > ys[0] ? X('还没开始') : X('那年本数', { 本数: y === 'all' ? ys.reduce((n, x) => n + WR[x].fin.length, 0) : tot(WR[y]) });
    [
      ['yp', k - 1],
      ['yx', k + 1],
    ].forEach(([i, j]) => {
      const y = k < 0 ? '' : line[j] || '';
      if (!y && document.activeElement === $(i)) $('yb').focus();
      $(i).disabled = !y;
      $(i).dataset.y = $(i).title = y;
      $(i).setAttribute('aria-label', y);
    });
    $('yn').textContent = name(cur);
    $('ym').innerHTML = [...line].reverse().concat('all').map((y) => `<button data-y="${y}"${y === cur ? ' aria-current="true" autofocus' : ''}><b>${E(name(y))}</b><small>${sum(y)}</small></button>`).join(''); // prettier-ignore
  };
  $('yr').onclick = (e) => {
    const y = e.target.closest('[data-y]')?.dataset.y;
    if (!y) return;
    $('ym').hidePopover();
    // the section being looked at stays where it is on the screen
    const id = !$('p-year').hidden && scrollY > 260 && here(),
      top = id && $(id).getBoundingClientRect().top;
    root.style.overflowAnchor = 'none';
    show(y === 'all' ? y : +y);
    if (id && $(id) && !$(id).hidden) {
      scrollBy(0, $(id).getBoundingClientRect().top - top);
      if ($(id).closest('#body')) enter($(id));
    }
    setTimeout(() => (root.style.overflowAnchor = ''), 400);
  };
  // Contents at the side: every section by a short name; on a phone a button that opens them
  const NAMES = {
      open: '',
      map: '地图',
      pass: '印章标题',
      au: '作者标题',
      when: '第二章',
      cal: '日历标题',
      time: '每月和历年',
      fin: '读完的书',
      pick: '划线标题',
      span: '翻开标题',
      road: '在读',
      day: '那年标题',
    },
    parts = () => Object.keys(NAMES).filter((i) => $(i) && !$(i).hidden),
    here = () =>
      parts()
        .filter((i) => $(i).getBoundingClientRect().top <= innerHeight * 0.4)
        .at(-1) || parts()[0];
  const contents = () => {
    $('ix').innerHTML = parts()
      .map((i) => `<button data-at="${i}"><span>${NAMES[i] ? X(NAMES[i]) : cur}</span><i></i></button>`)
      .join('');
    spy();
    if (root.matches('.tour')) bar(here(), true);
  };
  const spy = () => {
    const h = here();
    all('button', $('ix')).forEach((b) =>
      b.dataset.at === h ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'),
    );
    // a short last section may never get high enough to count as seen
    if (!run && scrollY + innerHeight > root.scrollHeight - 60)
      all(':is(#body, #p-years) section:not(.seen)').forEach((s) => s.getBoundingClientRect().bottom > innerHeight / 2 && enter(s));
  };
  addEventListener('scroll', spy, { passive: true });
  const jump = async (i, still) => {
    const e = $(i === 'fin' ? 'what' : i),
      y = i === 'open' ? 0 : e.getBoundingClientRect().top + scrollY - 61;
    if (still || calm) return scrollTo(0, y);
    if (Math.abs(y - scrollY) < innerHeight * 2.2) return scrollTo({ top: y, behavior: 'smooth' });
    // far away: a short fade instead of rushing past everything in between
    root.classList.add('jump');
    await new Promise((r) => setTimeout(r, 150));
    scrollTo(0, y);
    root.classList.remove('jump');
  };
  // A replay is started above the map it plays on: bring that into sight, but keep the timeline
  $('play').addEventListener('click', () => {
    const at = (i) => $(i).getBoundingClientRect(),
      d = Math.min(at('dots').top - 90, at('world').bottom - innerHeight + 10);
    if (d > 0) scrollBy({ top: d, behavior: calm ? 'auto' : 'smooth' });
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-at]'),
      x = $('ix');
    if (!b) return x.classList.remove('out');
    if (innerWidth < 1000 && !x.classList.contains('out')) return x.classList.add('out');
    x.classList.remove('out');
    jump(b.dataset.at);
  });
  // Playing: the page goes on by itself, section by section. What moves starts when the page has come to rest, so neither slows
  // the other. Scrolling, a click or a key pauses it; every section can be picked in the bar
  let run = 0; // the time this run started, 0 while paused
  const tick = (ms, f) =>
    new Promise((ok) => {
      const me = run;
      let t = 0,
        was = performance.now();
      const next = (n) => {
        if (run !== me) return ok(false);
        t += Math.min(n - was, 50);
        was = n;
        f?.(clamp(t / ms));
        t < ms ? requestAnimationFrame(next) : ok(true);
      };
      requestAnimationFrame(next);
    });
  const glide = async (y, rate = 260, least = 1200) => {
    const a = scrollY,
      d = Math.max(0, Math.min(y, root.scrollHeight - innerHeight)) - a,
      to = (p) => {
        scrollTo({ top: a + d * p, behavior: 'instant' });
        step(); // the covers on their way down, in the same frame
      };
    if (Math.abs(d) < 3) return true;
    if (calm) return (to(1), true);
    if (Math.abs(d) < innerHeight * 2.2)
      return tick(Math.max(least, (Math.abs(d) / rate) * 1000), (t) => to((1 - Math.cos(Math.PI * t)) / 2));
    root.classList.add('jump'); // far away: a short fade, as in jump()
    const ok = await tick(150);
    if (ok) to(1);
    root.classList.remove('jump');
    return ok;
  };
  const NM = (i) => (NAMES[i] ? X(NAMES[i]) : cur),
    bar = (at, again) => {
      const b = $('pg'),
        l = parts();
      if (again || !b.innerHTML)
        b.innerHTML = `<button data-go><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12M15 6v12"/><path d="M8 5.5v13l10.5-6.5z"/></svg></button><span role="group" aria-label="${X('目录')}">${l.map((i) => `<button data-seg="${i}" aria-label="${NM(i)}"><i></i></button>`).join('')}</span><b></b><button data-end aria-label="${X('退出')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
      b.dataset.at = at;
      b.classList.toggle('on', !!run);
      b.querySelector('[data-go]').setAttribute('aria-label', txt(run ? '暂停' : '继续'));
      b.querySelector('b').innerHTML = NM(at);
      all('[data-seg]', b).forEach((e, i) => {
        e.classList.toggle('y', i <= l.indexOf(at));
        i === l.indexOf(at) ? e.setAttribute('aria-current', 'true') : e.removeAttribute('aria-current');
      });
    };
  const play = async (from, goOn) => {
    Atlas.stop();
    const l = parts(),
      me = (run = performance.now());
    root.classList.add('tour');
    // what comes next and is out of sight gets its turn again
    all('#body section').forEach((s) => {
      const r = s.getBoundingClientRect();
      if (!calm && (r.top >= innerHeight || r.bottom <= 61)) s.classList.remove('seen', 'go');
    });
    for (let i = Math.max(0, l.indexOf(from)); i < l.length; i++) {
      const id = l[i],
        s = $(id),
        room = innerHeight - 61;
      bar(id);
      const z = s.getBoundingClientRect(),
        // the finished books come with the title of their chapter, if there is room for both
        a = id === 'fin' && z.bottom - $('what').getBoundingClientRect().top <= room ? $('what').getBoundingClientRect().top : z.top,
        T = a + scrollY - 61,
        H = z.bottom - a;
      const show = id === 'open' ? turn() : 0;
      let ok = await glide(
        id === 'open' ? 0 : H <= room ? T - (room - H) / 2 : goOn && id === from ? Math.max(T, Math.min(scrollY, T + H - room)) : T,
        ...(id === from ? [1200, 700] : []), // where the reader asked to go: quickly
      );
      if (ok && s.closest('#body') && !s.matches('.seen')) enter(s);
      ok &&= await tick(id === 'open' ? Math.max(3400, show + 400) : Math.min(6500, left(s)) + 2000);
      // the finished books show two more of their views, then the reader's own again
      if (ok && id === 'fin' && !calm) {
        const k = all('[data-v]', s).map((b) => b.dataset.v),
          now = s.querySelector('[data-v][aria-pressed="true"]')?.dataset.v,
          two = ['花的时间', '划线标题', '月份'].filter((x) => k.includes(x) && x !== now).slice(0, 2);
        for (const x of two.length ? [...two, now] : []) ok &&= await tick(swap('fin', x) + 1500);
        if (!ok && run !== me && s.isConnected && s.querySelector('[data-v][aria-pressed="true"]')?.dataset.v !== now) swap('fin', now);
      }
      if (ok && s.offsetHeight > room + 8) ok = (await glide(T + s.offsetHeight - room, 170)) && (await tick(1200));
      if (!ok) return;
    }
    stop();
  };
  const hold = () => {
      if (!run) return;
      run = 0;
      bar(here());
      watch();
    },
    stop = () => {
      run = 0;
      root.classList.remove('tour');
      $('pg').innerHTML = '';
      watch();
    },
    // to another section; playing goes on from there, paused stays paused
    leap = (id) => {
      if (!id) return;
      if (run) return play(id);
      jump(id);
      bar(id);
    };
  $('bp').onclick = () => (root.matches('.tour') ? stop() : play('open'));
  $('pg').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.seg) leap(b.dataset.seg);
    else if ('end' in b.dataset) stop();
    else run ? hold() : play(here(), true);
  };
  // pointing at a part of the bar gives its name
  ['pointerover', 'focusin', 'pointerout', 'focusout'].forEach((k) =>
    $('pg').addEventListener(k, (e) => {
      const g = /over|in$/.test(k) && e.target.closest('[data-seg]'),
        b = $('pg').querySelector('b');
      if (b) b.innerHTML = NM(g ? g.dataset.seg : $('pg').dataset.at);
    }),
  );
  ['wheel', 'touchmove'].forEach((k) => addEventListener(k, hold, { passive: true }));
  document.addEventListener('click', (e) => run && !e.target.closest('#pg, #bp') && hold());
  addEventListener('keydown', (e) => {
    if (!root.matches('.tour') || document.querySelector(`dialog[open], ${POP}`)) return;
    const l = parts(),
      d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (e.key === 'Escape') stop();
    else if (d) leap(l[l.indexOf($('pg').dataset.at) + d]);
    else if (e.key === ' ' && !e.target.closest('button, input, select, a')) {
      e.preventDefault();
      run ? hold() : play(here(), true);
    } else if (/^(ArrowUp|ArrowDown|Page|Home|End)/.test(e.key)) hold();
  });
  // Search, filter and order work alike on the shelf and for the notes. P holds what is picked in the panel, a list for every key;
  // `set` takes a tab or an order, `redo` draws the page again
  const finder = (id, P, set, redo) => {
    const m = $(id),
      one = (q) => m.querySelector(q),
      whole = new Set(), // lists opened to the end
      btn = (k, v, on, name, n) =>
        `<button data-f="${k}:${E(v)}" aria-pressed="${on}"><span>${E(name)}</span>${n == null ? '' : `<small>${N(n)}</small>`}</button>`;
    const again = (k) => {
      const f = document.activeElement.dataset.f;
      redo(k);
      if (f) (all('[data-f]', m).find((e) => e.dataset.f === f && e.offsetParent) || one('.tools button')).focus({ preventScroll: true });
    };
    one('.tools input').addEventListener('input', () => again());
    m.addEventListener('click', (e) => {
      const f = e.target.closest('[data-f]')?.dataset.f;
      if (!f) return;
      const [k, v] = [f[0], f.slice(2)];
      if (k === 'm') whole.add(v);
      else if (k in P) P[k] = v;
      else set(k, v);
      if (k === 'o') one('.op').hidePopover();
      again(k);
      if (k === 'm') all(`.fp [data-f^="${v}:"]`, m)[8]?.focus();
    });
    // Both panels open under the buttons, at the right edge
    m.addEventListener(
      'beforetoggle',
      (e) => {
        e.target.style.top = one('.tools').getBoundingClientRect().bottom + scrollY + 6 + 'px';
        e.target.style.right = root.clientWidth - one('.tabs').getBoundingClientRect().right + 'px';
      },
      true,
    );
    // hit(b, but) tells whether a book stays. Every number counts the books its button would show, so each group leaves its own choice (`but`) out
    return (pool, hit, titles, tabs, orders, o) => {
      const list = (k) => {
        const c = new Map(P[k] ? [[P[k], 0]] : []);
        pool.forEach((b) => b[k] && hit(b, k) && c.set(String(b[k]), (c.get(String(b[k])) || 0) + 1));
        const l = [...c].sort((x, y) => (k === 'y' ? y[0] - x[0] : y[1] - x[1])),
          top = whole.has(k) || l.length < 9 ? l : l.filter((x, i) => i < 7 || x[0] === P[k]);
        return `<div role="group" aria-label="${X(titles[k])}"><h3>${X(titles[k])}</h3>${btn(k, '', !P[k], txt('全部'))}${top.map(([v, n]) => btn(k, v, v === P[k], txt(v), n)).join('')}${top.length < l.length ? `<button data-f="m:${k}"><small>${X('还有几个', { n: l.length - top.length })}</small>${arrow('M5 9l7 7 7-7')}</button>` : ''}</div>`;
      };
      one('.tabs').innerHTML = tabs.map(([v, name, on, n]) => btn('s', v, on, txt(name), n)).join('');
      one('.fp').innerHTML = Object.keys(P).map(list).join('');
      one('.op').innerHTML = orders.map(([v, name]) => btn('o', v, v === o, txt(name))).join('');
      const b = one('.tools button:last-child'),
        name = txt(orders.find((x) => x[0] === o)[1]);
      b.hidden = orders.length < 2;
      b.querySelector('span').textContent = name;
      b.setAttribute('aria-label', comma(txt('排列'), name));
      one('.chips').innerHTML = Object.keys(P)
        .filter((k) => P[k])
        .map((k) => `<button data-f="${k}:" aria-pressed="true">${X(P[k])}${arrow('M6 6l12 12M18 6L6 18')}</button>`)
        .join('');
    };
  };
  // Shelf: covers only, standing on a line; titles show on hover and in the window of a book. The orders of every tab, its own first
  const ST = [
      [3, '读完', 'ygun'],
      [2, '在读', 'pugn'],
      [1, '翻过', 'ugn'],
      [0, '没打开', 'ag'],
      [4, '有声书', 'u'],
      [-1, '全部', 'yugn'],
    ],
    SO = { y: '按读完年份', p: '按进度', u: '按上次打开', a: '按作者和分类', g: '按作者国家', n: '按笔记多少', s: '状态' },
    F = { s: 3, ...store.get('wr-shelf2', {}) }, // the tab, and the order picked for each of them: o3, o2 and so on
    P = { g: '', c: '' }; // the country and category picked; both are open again on the next visit
  let within = -1; // the tab while searching: all of them, unless one is picked
  const tools = () => {
    if (F.s === 4 && !S.audio) F.s = 3;
    ['g', 'c'].forEach((k) => SHELF.some((b) => b[k] === P[k]) || (P[k] = ''));
    $('q').placeholder = txt('搜索框');
    $('nq').placeholder = txt('搜一句话');
    const no = [!S.web && txt('网络小说'), !S.audio && txt('有声书'), !S.priv && txt('私密书')].filter(Boolean),
      np = new Set(
        ys
          .flatMap((y) => WR[y].fin)
          .filter((b) => !b.g)
          .map((b) => b.i),
      ).size;
    $('foot').textContent = lines(
      txt('页脚', { 日期: full(META.asOf), 进度: Math.min(S.fin, 100) }),
      no.length && !GUEST && txt('页脚不含', { 内容: listed(no).toLowerCase() }),
      np && txt('页脚没标国家', { 本数: np }),
    );
  };
  // how: 's' or 'o' when another tab or order was picked, and the covers move
  const shelf = (how) => {
    if (!PAGE.includes('shelf')) return;
    const q = $('q').value.trim().toLowerCase();
    if (!q) within = -1;
    const s = q ? within : F.s,
      os = q && s < 0 ? 's' : ST.find((x) => x[0] === s)[2],
      o = os.includes(F['o' + s]) ? F['o' + s] : os[0],
      hit = (b, but) =>
        (but === 's' || s < 0 || b.st === s) && ['g', 'c'].every((k) => k === but || !P[k] || b[k] === P[k]) && (!q || hay(b).includes(q)),
      a = SHELF.filter((b) => hit(b)),
      left = SHELF.filter((b) => hit(b, 's')),
      nth = (b) => ST.findIndex((x) => x[0] === b.st),
      state = (b) => ST[nth(b)][1],
      day = (b) => ALL[b.i].d || '',
      late = (x, y) => y.u.localeCompare(x.u),
      known = (b) => BY.has(Who.key(b.za ?? b.a));
    // For every order: the heading a book comes under, the place of that heading, and the order below it
    const [head, rank, sort] = {
      y: [(b) => b.y || (b.st === 3 ? '读完年份不详' : state(b)), (l) => (l[0].y ? -l[0].y : nth(l[0])), (x, y) => day(y).localeCompare(day(x)) || late(x, y)], // prettier-ignore
      p: [(b) => (b.pg >= 50 ? '读到一半' : '一半以前'), (l) => -l[0].pg, (x, y) => y.pg - x.pg],
      u: [(b) => b.u.slice(0, 4) || '更早', (l) => -l[0].u.slice(0, 4), late],
      a: [(b) => (known(b) ? '读过作者' : b.c || '其他'), (l, k) => (k === '读过作者' ? -1e9 : k === '其他' ? 1 : -l.length), late],
      g: [(b) => b.g || '没标国家', (l, k) => (k === '没标国家' ? 1 : -l.length), late],
      n: [(b) => noteSteps()[notesIn(b.n)], (l) => -l[0].n, (x, y) => y.n - x.n],
      s: [state, (l) => nth(l[0]), late],
    }[o];
    store.set('wr-shelf2', F);
    fill(
      SHELF,
      hit,
      { g: '国家', c: '分类' },
      ST.filter(([v]) => v !== 4 || SHELF.some((b) => b.st === 4)).map(([v, k]) => [v, k, v === s, v < 0 ? left.length : left.filter((b) => b.st === v).length]), // prettier-ignore
      [...os].map((k) => [k, SO[k]]),
      o,
    );
    $('cnt').textContent = !a.length ? txt('没找到') : q || P.g || P.c ? txt('找到', { 本数: a.length }) : '';
    $('cnt').className = a.length ? 'vh' : 'sub'; // the number is already on the tabs
    const m = new Map();
    a.sort(sort).forEach((b) => m.set(head(b), [...(m.get(head(b)) || []), b]));
    const old = how && stand('#books [data-b] > :first-child');
    $('books').innerHTML = [...m]
      .sort((x, y) => rank(x[1], x[0]) - rank(y[1], y[0]))
      .map(([k, l]) => {
        const far = l.every((b) => b.st === 2);
        return `<div class="skr"><h2>${X(k)}<small>${of('几本', l.length)}</small></h2><div class="covers${far ? ' pc' : ''}">${l.map((b) => `<button data-b="${b.i}" aria-label="${E(comma(b.t, b.a))}" ${tip(b.t, b.a)}${far ? ` style="--p:${b.pg}%"` : ''}>${far ? `${upto(b)}<small>${b.pg}%</small>` : cv(b)}<i></i></button>`).join('')}</div></div>`;
      })
      .join('');
    if (old) shelve(old);
  };
  const fill = finder('p-shelf', P, (k, v) => (k === 'o' ? (F['o' + ($('q').value.trim() ? within : F.s)] = v) : $('q').value.trim() ? (within = +v) : (F.s = +v)), shelf); // prettier-ignore
  // The covers of another tab come down onto their shelves; in another order they line up first, as in swap(). Only those in sight move,
  // the lines they stand on stay
  const shelve = (old) => {
    const l = all('#books [data-b] > :first-child').filter((e) => e.getBoundingClientRect().top < innerHeight),
      same = l.some((e) => old.has(idOf(e)));
    if (calm || !l.length) return;
    const each = same ? spread(l, 900) : Math.min(16, 520 / l.length),
      end = (n) => (same ? UP + 160 + n * each + FALL : n * each + 420);
    // the numbers come after the covers they belong to
    const last = (e, n) => n >= 0 && e.animate([{ opacity: 0 }, {}], { duration: 400, delay: end(n) * 0.85, fill: 'backwards' });
    all('#books .skr').forEach((e) => last(e.querySelector('h2 small'), l.findLastIndex((c) => e.contains(c)))); // prettier-ignore
    l.forEach((e, n) => e.nextElementSibling.matches('small') && last(e.nextElementSibling, n));
    if (same && innerWidth >= 768) return settle(l, old, $('books').getBoundingClientRect(), each);
    l.forEach(
      (e, n) =>
      e.animate([{ opacity: 0, translate: '0 -26px' }, {}], { duration: 420, delay: n * Math.min(16, 520 / l.length), fill: 'backwards', easing: 'cubic-bezier(.3, 0, .3, 1)' }), // prettier-ignore
    );
  };
  // Notes: everything written or marked in the books finished, one book at a time, and one of the notes at random on top
  const NO = { w: '按最近写的', n: '按笔记多少', y: '按读完年份' },
    K = { s: '', o: 'w' }, // the tab (t thoughts, h highlights) and the order
    NP = { y: '', c: '' };
  let NB = [], // the finished books that have notes
    nb = '', // the one whose notes are open
    lead = null; // the note on top
  // The notes of a book, latest first. A highlight that is also the passage of a thought comes only once, with the thought
  const rows = (b, k, q) => {
    const T = b.th || [],
      with1 = new Set(k ? [] : T.map((t) => t.q)),
      a = (k === 'h' ? [] : T).concat(k === 't' ? [] : (b.hl || []).map((t, j) => ({ q: t, d: b.hd[j] })).filter((t) => !with1.has(t.q)));
    return (!q || hay(b).includes(q) ? a : a.filter((t) => `${t.c || ''}\n${t.q}`.toLowerCase().includes(q))).sort((x, y) => (y.d || '').localeCompare(x.d || '')); // prettier-ignore
  };
  const another = () => {
    const l = NB.flatMap((b) => rows(b, b.th?.length ? 't' : 'h').map((t) => ({ b, t }))),
      fit = l.filter(({ t }) =>
        t.c ? t.c.length > 7 && t.c.length <= 60 && t.q.length <= 100 && !t.q.includes('[插图]') : t.q.length > 15 && t.q.length <= 80,
      ),
      a = (fit.length ? fit : l).filter((x) => x.t !== lead?.t);
    lead = a[Math.floor(Math.random() * a.length)] || lead;
  };
  const drawLead = () => {
    const { b, t } = lead;
    $('lead').innerHTML =
      `<div><p class="${t.c ? 'c' : 'c q'}">${E(short(t.c || t.q))}</p>${t.c && t.q ? `<p class="q">${E(short(t.q))}</p>` : ''}<p class="m">${E(comma(quoted(b.t), full(t.d)))}</p></div><button data-b="${b.i}" aria-label="${E(b.t)}">${cv(b)}</button><button data-lead>${X('换一条')}</button>`;
  };
  const drawBook = () => {
    const q = $('nq').value.trim().toLowerCase(),
      b = NB.find((x) => x.i === nb),
      // what was searched for is marked
      say = (s) => {
        const i = q ? s.toLowerCase().indexOf(q) : -1;
        return i < 0 ? E(s) : `${E(s.slice(0, i))}<mark>${E(s.slice(i, i + q.length))}</mark>${say(s.slice(i + q.length))}`;
      };
    let y;
    all('[data-nb]').forEach((e) => e.setAttribute('aria-pressed', e.dataset.nb === nb));
    $('nr').innerHTML =
      `<h2>${E(b.t)}</h2><p class="sub">${E(comma(b.a, b.hl?.length && of('几条划线', b.hl.length), b.th?.length && of('几条想法', b.th.length)))}</p>${rows(
        b,
        K.s,
        q,
      )
        .map((t) => {
          const at = t.d?.slice(0, 4),
            line = `<article${t.c ? '' : ' class="only"'}><time>${md(t.d)}${at === y ? '' : `<small>${at || ''}</small>`}</time><div>${t.c ? `<p class="c">${say(t.c)}</p>` : ''}${t.q && !(t.c && t.q === '[插图]') ? `<p class="q">${say(t.q)}</p>` : ''}</div></article>`;
          y = at;
          return line;
        })
        .join('')}`;
  };
  const notes = () => {
    if (!PAGE.includes('notes')) return;
    const q = $('nq').value.trim().toLowerCase();
    NB = ys.flatMap((y) => WR[y].fin).filter((b) => b.th?.length || b.hl?.length);
    if (K.s && !NB.some((b) => rows(b, K.s).length)) K.s = '';
    Object.keys(NP).forEach((k) => NB.some((b) => String(b[k]) === NP[k]) || (NP[k] = ''));
    const has = Object.fromEntries(['', 't', 'h'].map((k) => [k, new Map(NB.map((b) => [b.i, rows(b, k, q).length]))])),
      hit = (b, but) => Object.keys(NP).every((k) => k === but || !NP[k] || String(b[k]) === NP[k]),
      sum = (k) => NB.filter((b) => hit(b)).reduce((n, b) => n + has[k].get(b.i), 0),
      last = new Map(NB.map((b) => [b.i, rows(b, K.s)[0]?.d || ''])),
      n = has[K.s],
      l = NB.filter((b) => hit(b) && n.get(b.i)).sort(
        { w: (x, y) => last.get(y.i).localeCompare(last.get(x.i)), n: (x, y) => n.get(y.i) - n.get(x.i), y: (x, y) => (y.d || y.y + '').localeCompare(x.d || x.y + '') }[K.o], // prettier-ignore
      );
    fillN(
      NB.filter((b) => n.get(b.i)),
      hit,
      { y: '年份', c: '分类' },
      [['', '全部'], ['t', '想法'], ['h', '划线']].filter(([k]) => !k || NB.some((b) => (k === 't' ? b.th : b.hl)?.length)).map(([k, t]) => [k, t, k === K.s, sum(k)]), // prettier-ignore
      Object.entries(NO),
      K.o,
    );
    $('nn').textContent = !NB.length ? txt('没有笔记') : !l.length ? txt('没找到') : q ? of('几条', sum(K.s)) : '';
    $('nn').className = l.length ? 'vh' : 'sub';
    if (!l.some((b) => b.i === nb)) nb = l[0]?.i;
    if (!lead || !NB.some((b) => b.i === lead.b.i)) another();
    // looking for something, the results come first
    $('nl').innerHTML = !l.length
      ? ''
      : `${q || Object.values(NP).some(Boolean) ? '' : '<div class="lead" id="lead"></div>'}<div class="nt"><div class="nb" role="group" aria-label="${X('书名')}">${l.map((b) => `<button data-nb="${b.i}">${cv(b)}<span>${E(b.t)}</span><small>${N(n.get(b.i))}</small></button>`).join('')}</div><div class="nr" id="nr" aria-live="polite"></div></div>`;
    if (!l.length) return;
    if ($('lead')) drawLead();
    drawBook();
  };
  const fillN = finder('p-notes', NP, (k, v) => (K[k] = v), notes);
  $('p-notes').addEventListener('click', (e) => {
    const b = e.target.closest('[data-nb]');
    if (b) {
      nb = b.dataset.nb;
      drawBook();
      b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calm ? 'auto' : 'smooth' });
      const up = $('nr').getBoundingClientRect().top - (innerWidth < 768 ? 200 : 84);
      if (up < 0) scrollBy({ top: up, behavior: 'instant' });
      if (!calm) $('nr').animate([{ opacity: 0 }, {}], 260);
    }
    if (e.target.closest('[data-lead]')) {
      another();
      drawLead();
      if (!calm) all('.c, .q, .m, .cv', $('lead')).forEach((e) => e.animate([{ opacity: 0 }, {}], 420));
      $('lead').querySelector('[data-lead]').focus({ preventScroll: true });
    }
  });
  // All years side by side: the books in stacks, the hours of every month, and the year each country and province was first lit up
  const LIT = {}; // for each of the two maps: the places new in every year, the books of each ('' for those without), the one picked, what lights them, the start of its replay or 0
  const ym = (y, m) => (en() ? `${month(m)} ${y}` : `${y} 年 ${month(m)}`);
  // What the pointer is told about a place: how many books, and the one that lit it up
  const litBy = (id, n) => {
    const a = LIT[id].at.get(n);
    return [`${txt(n)}　${of('几本', a.length)}`, txt('点亮于', { 日期: a[0].d ? full(a[0].d) : a[0].y, 书名: a[0].t })];
  };
  const years = () => {
    if (!PAGE.includes('years')) return;
    const Y = [...ys].reverse(),
      H = Object.fromEntries(window.YEARS.map((r) => [r.y, r.h])),
      hours = Y.reduce((n, y) => n + (H[y] || 0), 0),
      l = Y.flatMap((y) => WR[y].fin),
      num = (n) => (en() ? n : (['', '一', '两', '三', '四', '五', '六', '七', '八', '九', '十'][n] ?? n + ' ')),
      to = (y, s) => (PAGE.includes('year') ? `<button data-y="${y}">${s}</button>` : `<b>${s}</b>`),
      was = all('#p-years .seen').map((e) => e.id);
    let k = 0;
    // where: the place of a book; none: the books that lack one
    const map = (id, cls, where, title, label, none = []) => {
      const at = new Map();
      l.forEach((b) => where(b) && at.set(where(b), [...(at.get(where(b)) || []), b]));
      const n = at.size,
        first = Y.map((y) => [y, [...at.keys()].filter((g) => at.get(g)[0].y === y)]).filter((x) => x[1].length),
        pick = LIT[id]?.pick;
      if (none.length) at.set('', none);
      LIT[id] = { first, at, pick: at.has(pick) ? pick : null };
      return (
        n &&
        `<section id="${id}"${cls}><div class="in"><div class="hh"><h2>${title(n)}</h2>${first.length > 1 ? `<button data-again="${id}"></button>` : ''}</div><div class="wd"><svg role="img" aria-label="${X(label)}"></svg><div><div class="wy"><dl>${first.map(([y, g]) => `<div><dt>${y}</dt><dd>${listed(g.map((x) => `<button data-pl="${E(x)}" ${tip(...litBy(id, x))}>${E(txt(x))}</button>`))}</dd></div>`).join('')}</dl>${none.length ? `<p><button data-pl="">${X('省份没标', { 本数: none.length })}</button></p>` : ''}</div><div class="wb"></div></div></div></div></section>`
      );
    };
    $('p-years').innerHTML = [
      `<section id="ysum"><div class="in"><div class="hh"><h1>${X('历年页标题', { 年数: num(Y.length), 本数: l.length })}</h1><p>${E(comma(Y.length > 1 ? txt('从到', { 从: Y[0], 到: Y.at(-1) }) : Y[0], hours && of('几小时', N(Math.round(hours)))))}</p></div><div class="sky" style="--l:${Math.min(40, 2100 / l.length)}ms">${Y.map(
        (y) =>
          `<div class="sy"><p>${WR[y].fin.map((b) => `<button data-b="${b.i}" style="--n:${k++}" aria-label="${E(b.t)}" ${tip(b.t, b.d ? full(b.d) : y)}>${cv(b)}</button>`).join('')}<i></i></p><div style="--n:${k}">${to(y, y)}<span>${of('几本', WR[y].fin.length)}</span>${H[y] == null ? '' : `<span>${of('几小时', N(Math.round(H[y])))}</span>`}</div></div>`,
      ).join('')}</div></div></section>`,
      hours &&
        `<section id="ymon" class="pale"><div class="in"><h2>${X('每个月')}</h2><p class="sub">${X('每个月说明')}</p><div class="mos"><span></span>${Array.from({ length: 12 }, (_, m) => `<span>${en() ? month(m + 1).replace(/^./, '$&<i>') + '</i>' : m + 1 + '<i> 月</i>'}</span>`).join('')}<span>${X('小时')}</span>${Y.map((y, r) => `<b>${y}</b>${WR[y].months.map((v, m) => `<${v ? `button data-ym="${y}-${m + 1}" aria-label="${E(ym(y, m + 1))}"` : 'u'} class="${v < 0.5 ? '' : v < 20 ? 'l0' : v < 45 ? 'l1' : 'l2'}" style="--n:${r * 3 + m}" ${tip(of('几小时', v), ym(y, m + 1))}></${v ? 'button' : 'u'}>`).join('')}<em style="--n:${r * 3 + 12}">${N(Math.round(H[y] || 0))}</em>`).join('')}</div></div></section>`,
      map('ylit', '', (b) => b.g, (n) => X('哪年点亮标题', { 国家数: n }), '世界地图'), // prettier-ignore
      map('ycn', ' class="pale"', (b) => b.g === '中国' && b.p, (n) => X('哪年点亮省份', { 省份数: n }), '中国分省地图', l.filter((b) => b.g === '中国' && !b.p)), // prettier-ignore
    ]
      .filter(Boolean)
      .join('');
    was.forEach((i) => $(i)?.classList.add('seen'));
    lay();
    lit();
    watch();
  };
  // As many covers side by side as it takes for the highest stack to stay about as high as the window allows
  const lay = () => {
    const s = document.querySelector('.sky');
    if (!s?.offsetWidth || innerWidth < 768) return;
    const w = s.querySelector('p').clientWidth,
      most = Math.max(1, ...ys.map((y) => WR[y].fin.length));
    let c = 3;
    for (const x of [64, 56, 48, 42, 36, 31, 27, 24, 21]) {
      c = Math.max(3, Math.floor((w + 3) / (x + 3)));
      if (Math.ceil(most / c) * (((w - 3 * (c - 1)) / c) * 1.44 + 3) <= Math.min(460, innerHeight - 300)) break;
    }
    s.style.setProperty('--c', c);
  };
  // The maps with the places of the first n years, all of them without n. A saved picture gives its own width w and always shows the years
  const lit = (w) => {
    for (const [id, m] of Object.entries(LIT)) {
      const s = $(id)?.querySelector('svg'),
        W = w || s?.clientWidth;
      m.replay = 0;
      if (!s || !W) continue;
      m.glow = Atlas.still(s, W, id === 'ycn' && Math.min(W * 0.72, w ? 470 : Math.min(470, innerHeight * 0.6)));
      const pick = m.pick;
      if (w) m.pick = null;
      upTo(id);
      m.pick = pick;
    }
  };
  const upTo = (id, n = LIT[id].first.length, ring) => {
    const { first, glow, replay } = LIT[id];
    glow(first.slice(0, n).flatMap((x) => x[1]), ring ? first[n - 1][1] : []); // prettier-ignore
    all(`#${id} dl > div`).forEach((e, i) => e.classList.toggle('wait', i >= n));
    document.querySelector(`#${id} .wd p`)?.classList.toggle('wait', n < first.length);
    all(`#${id} svg [data-pl]`).forEach((e) => ([e.dataset.tip, e.dataset.lab] = litBy(id, e.dataset.pl)));
    const b = document.querySelector(`[data-again=${id}]`);
    if (b) b.textContent = txt(replay ? '停下' : '重放多年');
    beside(id);
  };
  // The books of the place picked take the place of the years
  const beside = (id) => {
    const { at, pick } = LIT[id],
      a = at.get(pick),
      w = document.querySelector(`#${id} .wd`);
    w.classList.toggle('pk', !!a);
    w.querySelector('svg').classList.toggle('dim', !!(a && pick));
    all('svg [data-pl]', w).forEach((e) => e.classList.toggle('me', e.dataset.pl === pick));
    w.querySelector('.wb').innerHTML = !a
      ? ''
      : `<div class="wh2"><h3>${pick ? E(txt(pick)) : X('没标省份')}</h3><span>${of('几本', a.length)}</span><button data-pl="${E(pick)}">${X('全部年份')}</button></div><div class="wl">${a.map((b, i) => `<button data-b="${b.i}"><b>${a[i - 1]?.y === b.y ? '' : b.y}</b>${cv(b)}<span>${E(b.t)}<small>${E(b.a)}<i>${dots(b)}</i></small></span></button>`).join('')}</div>`;
  };
  const choose = (id, n, keys) => {
    const m = LIT[id],
      was = m.pick;
    m.pick = was === n ? null : n;
    m.replay = 0;
    upTo(id);
    $('tip').hidden = true;
    const w = $(id).querySelector('.wd');
    // what was pressed is gone now; only someone on the keyboard needs the focus somewhere else
    if (keys)
      (m.pick === null ? all('.wy [data-pl]', w).find((e) => e.dataset.pl === was) : w.querySelector('.wh2 button')).focus({
        preventScroll: true,
      });
    if (!calm && m.pick !== null) w.querySelector('.wb').animate([{ opacity: 0 }, {}], 260);
  };
  // A month: what was finished in it, and what else was read
  const inMonth = (y, m) => {
    const k = `${m}`.padStart(2, '0') + '-',
      done = WR[y].fin.filter((b) => b.d?.startsWith(`${y}-${k}`)),
      had = new Set(done.map((b) => b.i));
    if (!IDX) index();
    const more = [...new Set(Object.keys(IDX).filter((d) => d.startsWith(k)).sort().flatMap((d) => Object.keys(IDX[d][y]?.b || {})))].filter((i) => !had.has(i)).map((i) => ALL[i]); // prettier-ignore
    $('dc').innerHTML =
      `<div class="bd one"><div><h2 id="dt">${E(ym(y, m))}</h2><p>${of('几小时', WR[y].months[m - 1])}</p></div></div><div class="th">${done.length ? `<h3>${X('弹窗本数', { 本数: done.length })}</h3><div class="wall">${tiles(done)}</div>` : ''}${more.length ? `<h3>${X('翻过没读完', { 本数: more.length })}</h3><div class="wall">${tiles(more, (b) => (b.d ? X('卡片读完日期', { 日期: b.d.replace(/-/g, '.') }) : b.pg ? `${X('读到')} ${b.pg}%` : '&nbsp;'))}</div>` : ''}${done.length + more.length ? '' : `<p>${X('这个月没有书')}</p>`}</div>`;
    pane(false);
  };
  const relive = async (id) => {
    const m = LIT[id],
      me = (m.replay = performance.now());
    m.pick = null;
    upTo(id, 0);
    for (let n = 1; n <= m.first.length; n++) {
      await new Promise((r) => setTimeout(r, n > 1 ? 1300 : 500));
      if (m.replay !== me || LIT[id] !== m) return;
      upTo(id, n, true);
    }
    m.replay = 0;
    upTo(id);
  };
  const rest = (id) => {
    LIT[id].replay = 0;
    if (LIT[id].glow) upTo(id);
  };
  let wide = innerWidth;
  addEventListener('resize', () => {
    if (page !== 'years' || wide === innerWidth) return;
    wide = innerWidth;
    lay();
    lit();
  });
  $('p-years').addEventListener('click', (e) => {
    const y = e.target.closest('[data-y]')?.dataset.y;
    const m = e.target.dataset.again,
      at = e.target.closest('[data-pl]'),
      mo = e.target.closest('[data-ym]');
    if (m) LIT[m].replay ? rest(m) : relive(m);
    if (at) choose(at.closest('section').id, at.dataset.pl, !e.detail);
    if (mo) inMonth(...mo.dataset.ym.split('-').map(Number));
    if (!y) return;
    show(+y);
    location.hash = '#year';
  });
  // Settings panel
  const RAMP = ['灰绿', '灰蓝', '灰粉', '灰紫', '灰褐', '灰黑'],
    sd = $('sd'),
    xd = $('xd');
  const look = () => {
    root.dataset.col = S.col;
    S.look ? (root.dataset.look = S.look) : delete root.dataset.look;
    Themes.look();
  };
  const pages = () => {
    show(cur);
    tools();
    shelf();
    notes();
    years();
  };
  const redo = () => {
    calc();
    pages();
  };
  const again = () => {
    const y = scrollY;
    redo();
    scrollTo(0, y);
  };
  const num = (f) => POOL.filter(f).length;
  const sw = (k, t, sm) =>
      `<label class="li"><span>${X(t)}${sm ? `<small>${sm}</small>` : ''}</span><input type="checkbox" role="switch" data-o="${k}"></label>`,
    sl = (k, t, a) =>
      `<label class="li">${X(t)}<select data-o="${k}">${a.map(([v, n]) => `<option value="${v}">${X(n)}</option>`).join('')}</select></label>`;
  const panel = () => {
    sd.innerHTML = `<div class="pn"><div class="hd"><h2 id="sdt">${X('设置')}</h2><button data-x>${X('关闭')}</button></div><div id="su"></div>
<fieldset><legend>${X('语言')}</legend><span class="sg">${Object.entries(LANGS)
      .map(([v, n]) => `<button data-lg="${v}" lang="${n[0]}">${n[1]}</button>`)
      .join('')}</span>${online ? sw('tr', '自动查英文名', X('自动查英文名说明')) : ''}</fieldset>
${
  GUEST
    ? ''
    : `<fieldset><legend>${X('哪些书')}</legend>${sw(
        'web',
        '网络小说',
        of(
          '几本',
          num((b) => b.web),
        ),
      )}${sw('audio', '有声书', X('有声书说明', { 张数: num((b) => b.au) }))}${sw(
        'priv',
        '私密书',
        of(
          '几本',
          num((b) => b.sec && !b.web && !b.au && !META.hide.includes(b.i)),
        ),
      )}<div class="li"><span>${X('隐藏的书')}<small id="hn"></small></span></div><input type="search" id="hq" aria-label="${X('隐藏搜索')}" placeholder="${X('隐藏搜索')}"><div class="hl" id="hl"></div></fieldset>
<fieldset><legend>${X('作者来自哪里')}</legend>${online ? sw('auto', '自动查', X('自动查说明')) : ''}<div class="li"><span>${X('没标国家的作者')}<small id="wn"></small></span></div><input type="search" id="wq" aria-label="${X('搜作者')}" placeholder="${X('搜作者')}"><div class="hl" id="wa"></div>
<datalist id="wl">${SPOTS.map((x) => `<option value="${E(place(x))}">`).join('')}</datalist></fieldset>
<fieldset><legend>${X('怎么算')}</legend>${sl('fin', '读完', [
        [80, '进度到 80%'],
        [90, '进度到 90%'],
        [95, '进度到 95%'],
        [101, '只算标了读完的'],
      ])}${sl('road', '在读标准', [
        [5, '进度到 5%'],
        [15, '进度到 15%'],
        [30, '进度到 30%'],
      ])}</fieldset>`
}
<fieldset><legend>${X('颜色')}</legend><div class="cs">${RAMP.map((c) => `<button data-c="${c}" data-col="${c}"><span><i></i><i></i><i></i></span>${X(c)}</button>`).join('')}</div><div class="cs ts">${Themes.names.map((c) => `<button data-c="${c}" data-col="${c}"><span></span>${X(c)}</button>`).join('')}</div><div class="li">${X('深浅')}<span class="sg">${[
      ['', '跟随系统'],
      ['light', '浅色'],
      ['dark', '深色'],
    ]
      .map(([v, n]) => `<button data-lk="${v}">${X(n)}</button>`)
      .join('')}</span></div></fieldset>
${
  !PAGE.includes('year')
    ? ''
    : `<fieldset><legend>${X('地图重放')}</legend>${sl('hop', '点亮方式', [
        ['none', '只点亮'],
        ['dot', '光点'],
        ['plane', '纸飞机'],
      ])}${sl('hold', '每本停留', [
        [1000, '1 秒'],
        [1500, '1.5 秒'],
        [3000, '3 秒'],
      ])}</fieldset>`
}
<p class="er" id="se" role="alert"></p><button id="s0">${X('恢复默认')}</button><div id="sx"></div></div>`;
    if (!GUEST) {
      $('hq').addEventListener('input', sync);
      $('wq').addEventListener('input', byAuthor);
    }
    $('s0').onclick = () => {
      // a friend gets back what the page came with: which books count was decided when it was made
      Object.assign(S, GUEST ? SAVED['wr-set'] : DEF, { hid: S.hid, own: S.own, nm: S.nm, lang: S.lang });
      put('*');
    };
  };
  const sync = () => {
    [sd, xd].forEach((d) =>
      d.querySelectorAll('[data-o]').forEach((e) => (e.type === 'checkbox' ? (e.checked = !!S[e.dataset.o]) : (e.value = S[e.dataset.o]))),
    );
    all('select[data-o]').forEach((e) => e.selectedIndex < 0 && (e.selectedIndex = 0)); // squares are only for the year
    sd.querySelectorAll('[data-c]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.c === S.col));
    sd.querySelectorAll('[data-lk]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lk === S.look));
    sd.querySelectorAll('[data-lg]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lg === LANG));
    if (GUEST) return; // no books and authors in a friend's settings
    const q = $('hq').value.trim().toLowerCase(),
      h = POOL.filter((b) => hid(b.i));
    $('hn').textContent = h.length ? of('几本', h.length) : txt('还没有');
    $('hl').innerHTML =
      (q
        ? POOL.map(english)
            .filter((b) => hay(b).includes(q))
            .slice(0, 30)
        : h.map(english)
      )
        .map(
          (b) =>
            `<div class="li"><span class="bn">${cv(b)}<span>${E(b.t)}</span></span><button data-h="${b.i}">${X(hid(b.i) ? '放回来' : '隐藏')}</button></div>`,
        )
        .join('') || (q ? `<p class="sub">${X('没找到')}</p>` : '');
    byAuthor();
  };
  // Authors in Settings: those without a country, or what was searched for. Not redrawn while one of them is being filled in
  const byAuthor = () => {
    const q = $('wq').value.trim().toLowerCase(),
      all = [...new Map(POOL.filter((b) => vis(b) && !b.au && b.a).map((b) => [Who.key(b.a), from(b)])).values()],
      no = all.filter((b) => !b.g);
    $('wn').textContent = no.length ? of('几位', no.length) : txt('还没有');
    if ($('wa').contains(document.activeElement)) return;
    $('wa').innerHTML =
      (q ? all.filter((b) => (b.a + b.za).toLowerCase().includes(q)) : no)
        .slice(0, 30)
        .map((b) => `<div class="li"><span>${E(b.a)}</span>${askWhere(b)}</div>`)
        .join('') || (q ? `<p class="sub">${X('没找到')}</p>` : '');
  };
  // Look up the authors still blank, books read most recently first. A failed lookup is tried again next time
  const online = window.API || window.SET;
  const batch = async (todo, find) => {
    const got = {};
    try {
      while (todo.length) {
        const part = todo.splice(0, 60),
          r = await find(part.map(([, b]) => b));
        part.forEach(([k]) => (got[k] = r[k] || 0)); // shortcut: what Wikidata does not know is not asked again until Settings are reset
      }
    } catch (e) {
      console.warn(e);
    }
    return got;
  };
  const save = async (k, got) => {
    while (Atlas.busy()) await new Promise((r) => setTimeout(r, 1000)); // redrawing would stop the replay
    if (Object.keys(got).length) put(k, { ...S[k], ...got });
  };
  const look4 = async () => {
    const seen = POOL.filter((b) => vis(b) && !b.au && b.a),
      each = (l) => [...new Map(l.map((b) => [Who.key(b.a), b]))].filter(([k]) => k);
    if (S.auto)
      await save(
        'wiki',
        await batch(
          each(seen).filter(([k, b]) => !S.own[k] && !(k in S.wiki) && (!b.g || (b.g === '中国' && !b.p))),
          (l) => Who.find(l.map((b) => b.a)),
        ),
      );
    if (!en() || !S.tr) return;
    // English names, only once the page is in English. Privately read books are not sent anywhere
    const zh = /[\u4e00-\u9fff]/,
      open = seen.filter((b) => !b.sec),
      new1 = (k) => !(k in S.nm) && !(k in S.nw);
    await save(
      'nw',
      await batch(
        each(open)
          .map(([k, b]) => ['@' + k, b])
          .filter(([k, b]) => zh.test(b.a) && !b.ae && new1(k)),
        async (l) => Object.fromEntries(Object.entries(await Who.names(l.map((b) => b.a))).map(([k, v]) => ['@' + k, v])),
      ),
    );
    await save(
      'nw',
      await batch(
        open.filter((b) => zh.test(b.t) && !b.te && new1(b.i)).map((b) => [b.i, { ...b, ae: b.ae || S.nw['@' + Who.key(b.a)] }]),
        Who.titles,
      ),
    );
  };
  let seeking = Promise.resolve();
  const seek = () => online && (seeking = seeking.then(look4));
  let saving = Promise.resolve();
  const put = (k, v) => {
    S[k] = v;
    store.set('wr-set', S);
    if (window.SET)
      saving = saving
        .then(() => fetch('api/set', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(S) }))
        .then((r) => {
          if (!r.ok) throw 0;
          $('se').textContent = '';
        })
        .catch(() => ($('se').textContent = txt('设置没存上')));
    look();
    if (k === 'col' || k === '*') Themes.paint();
    if (k === 'lang') words();
    if (k === 'hop' || k === 'hold' || k === '*') Atlas.set(S.hop, S.hold);
    if (['web', 'audio', 'priv', 'hid', 'fin', 'road', 'lang', 'auto', 'own', 'wiki', 'tr', 'nm', 'nw', '*'].includes(k)) again();
    if (['auto', 'tr', 'lang', '*'].includes(k)) seek();
    sync();
  };
  sd.addEventListener('change', (e) => {
    const k = e.target.dataset.o;
    if (k) put(k, e.target.type === 'checkbox' ? +e.target.checked : typeof DEF[k] === 'number' ? +e.target.value : e.target.value);
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.c) put('col', d.c);
    else if (d.lk != null) put('look', d.lk);
    else if (d.lg) put('lang', d.lg);
    else if (d.h) {
      put('hid', { ...S.hid, [d.h]: +!hid(d.h) });
      if (dlg.open) dlg.close();
    } else if ('x' in d) b.closest('dialog').close();
  });
  [sd, xd].forEach((d) =>
    d.addEventListener('click', (e) => {
      if (e.target === d) d.close();
    }),
  );
  $('bs').onclick = () => {
    if (!GUEST) $('hq').value = '';
    sync();
    sd.showModal();
    sd.scrollTop = 0;
  };
  // Save as image: html2canvas-pro redraws the page off screen. The phone layout is laid out 540 px wide and drawn at 1080
  const LIB = [
      'https://cdn.jsdelivr.net/npm/html2canvas-pro@2.7.0/dist/html2canvas-pro.min.js',
      'sha384-LR+b6GYWoOedlNdyAW8edD0u7C+SRzip00TNQNYnFmbeaMOrZN1l+ss2T3Zdwuu3',
    ],
    lib = () =>
      window.html2canvas
        ? Promise.resolve()
        : new Promise((r, j) => {
            const s = document.createElement('script');
            s.src = LIB[0];
            s.integrity = LIB[1];
            s.crossOrigin = 'anonymous';
            s.onload = r;
            s.onerror = () => {
              s.remove();
              j(Error('lib'));
            };
            document.head.append(s);
          });
  const phoneOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
  // A canvas side is at most 32767 px, and iPhones also cap the total. Measure first: shrink down to `lo` if one picture then fits, otherwise split by section
  const fits = (w, k) => (phoneOS ? Math.min(16e3 / k, 16e6 / (w * k * k)) : 32e3 / k);
  // Square pictures: narrowest and widest layout in px, and a list that may be cut short (never one whose title gives a number)
  const SQ = {
      map: [720, 720],
      pass: [540, 1100],
      time: [540, 900],
      fin: [640, 1600],
      pick: [560, 820, '.pick article'],
      get span() {
        return $('span').querySelector('.sp') ? [620, 800, '.sp .sr:not(.yx)'] : [640, 1100];
      },
      au: [640, 1000, '.ar'],
      road: [540, 1100],
      day: [900, 1100],
    },
    NINE = ['open', 'map', 'pass', 'cal', 'time', 'fin', 'pick', 'span', 'au', 'day', 'road'];
  const snap = async (ids) => {
    await lib();
    const m = S.xl === 'm' || (S.xl === 's' && page !== 'year'),
      sq = S.xl === 's' && page === 'year',
      w = sq ? 720 : m ? 540 : 1280,
      hi = m ? 2 : 1.5,
      lo = m ? 1.5 : 1.1,
      whole = page === 'shelf' || page === 'notes', // drawn in one piece
      el = $('p-' + page),
      y0 = scrollY,
      cut = S.priv && !S.xv;
    const back = () => {
      document.querySelectorAll('.html2canvas-container').forEach((f) => f.remove());
      if (cut) {
        S.priv = 1;
        redo();
      }
      if (page === 'year') Atlas.size();
      if (page === 'years') lit();
      root.classList.remove('still');
      if (!calm) root.classList.add('anim');
      scrollTo(0, y0);
    };
    // A chapter heading travels with the first selected section of that chapter
    const lead = (e) => {
        for (let n = e.nextElementSibling; n && !n.classList.contains('chap'); n = n.nextElementSibling)
          if (ids.includes(n.id)) return n.id;
        return '';
      },
      want = (e, part) => !part || part.includes(e.id) || (e.classList.contains('only') && ids.length > 1 && part.includes(lead(e)));
    // A square holds one section. Start at phone width and widen until it fits; past `most`, drop rows from the end of a list
    const square = (D, t, id, k) => {
      const frame = D.defaultView.frameElement,
        e = D.getElementById(id),
        [least, most, rows] = SQ[id] || [540, 760];
      D.documentElement.classList.add('sq');
      if (id !== 'open') {
        const y = D.createElement('span');
        y.className = 'yr';
        y.textContent = cur === 'all' ? txt('从到', { 从: ys.at(-1), 到: ys[0] }) : cur;
        e.querySelector('.in').prepend(y);
        t.style.setProperty('--y', cur === 'all' ? 24 : 12);
      }
      let W = least;
      const fit = () => {
        frame.width = W;
        t.style.width = W + 'px';
        even(D);
        Themes.paint(D);
        t.style.setProperty('--u', W / 100 + 'px'); // headings and margins come out the same size in every square
        return e.scrollHeight <= W;
      };
      while (!fit() && W < most) W += 20;
      if (rows) for (let l = [...e.querySelectorAll(rows)]; !fit() && l.length > 1;) l.pop().remove();
      while (!fit() && W < 6000) W = Math.ceil(W * 1.02);
      e.style.height = t.style.height = W + 'px';
      Themes.paint(D);
      if (k) return;
      throw Object.assign(Error('plan'), { side: W }); // the size is known only now, and html2canvas wants the scale up front
    };
    const layout = (D, t, part, plan, k) => {
      D.documentElement.classList.add('exp');
      all('.gone, .wait, .cur', D).forEach((e) => e.classList.remove('gone', 'wait', 'cur'));
      all('[data-to]', D).forEach((e) => (e.firstChild.data = N(+e.dataset.to)));
      even(D);
      // html2canvas gives a drawing the size it has on the screen; here it has to follow its column
      all('.st, .wd svg', D).forEach((e) =>
        ['width', 'height', 'inline-size', 'block-size', 'transform-origin'].forEach((p) => e.style.removeProperty(p)),
      );
      if (!S.xq) D.documentElement.classList.add('nq');
      t.querySelectorAll('.pick article').forEach((a) => {
        const h = D.createElement('h3');
        h.textContent = ALL[picks[+a.dataset.pk].i].t;
        a.querySelector('select').replaceWith(h);
      });
      if (sq) return square(D, t, part[0], k);
      if (page === 'year') {
        const p = D.createElement('p');
        p.className = 'xf';
        p.textContent = txt('图片落款', { 年: cur === 'all' ? txt('从到', { 从: ys.at(-1), 到: ys[0] }) : cur });
        t.append(p);
      }
      Themes.paint(D);
      if (!plan) return;
      const H = (e) => e.getBoundingClientRect().height,
        tall = H(t);
      if (tall <= fits(w, hi)) return;
      const e = Error('plan');
      if (tall <= fits(w, lo) || !part || part.length < 2) {
        let q = hi;
        while (q > 0.3 && tall > fits(w, q)) q -= 0.02;
        e.plan = [[part, q]];
      } else {
        e.plan = [];
        let sum = 1e9;
        t.querySelectorAll('section[id]').forEach((x) => {
          if (!part.includes(x.id)) return;
          const h = H(x);
          if (sum + h + 200 > fits(w, hi)) {
            let q = hi;
            while (q > 0.3 && h + 200 > fits(w, q)) q -= 0.02;
            e.plan.push([[], q]);
            sum = 0;
          }
          e.plan.at(-1)[0].push(x.id);
          sum += h;
        });
      }
      throw e;
    };
    const one = (part, k, plan) =>
      html2canvas(el, {
        windowWidth: w,
        windowHeight: 900,
        scale: k,
        logging: false,
        backgroundColor: getComputedStyle(document.body).backgroundColor,
        ignoreElements: (e) =>
          e.tagName === 'DIALOG' ||
          e.tagName === 'SCRIPT' ||
          e.matches('header.top,footer') ||
          (e.tagName === 'SECTION' && !whole && !want(e, part)),
        onclone: async (D, t) => {
          layout(D, t, part, plan, k);
          if (!window.COVER) return;
          // hosted version: a canvas can only be saved if its pictures come from this site
          await Promise.all(
            [...t.querySelectorAll('img')].map((i) => {
              if (!i.src.startsWith('http') || i.src.startsWith(location.origin)) return;
              i.loading = 'eager';
              i.src = new URL('cover?url=' + encodeURIComponent(i.src), location);
              return i.decode().catch(() => {});
            }),
          );
        },
      });
    Atlas.stop();
    Object.keys(LIT).forEach(rest);
    all('.go').forEach((e) => e.classList.remove('go')); // or everything would move again when .still goes
    turned(); // covers still turning would come out blank
    root.classList.remove('anim'); // everything in its place, seen or not; the copy takes over the colours of the maps from here
    root.classList.add('still'); // .still turns transitions off, or the map is caught halfway through changing colour
    try {
      if (cut) {
        S.priv = 0;
        redo();
      }
      if (page === 'year') Atlas.size(w);
      if (page === 'years') lit(m ? 508 : 720);
      if (!whole && !ids.some((i) => $(i) && !$(i).hidden)) throw Error('none');
      if (sq) {
        const a = [];
        for (const i of ids) {
          const e = await one([i]).catch((e) => e);
          if (!e.side) throw e;
          const c = await one([i], 1440.01 / e.side),
            q = document.createElement('canvas'),
            n = Math.min(c.width, c.height, 1440); // zoomed or dense screens round to a pixel or two more
          q.width = q.height = 1440;
          q.getContext('2d').drawImage(c, 0, 0, n, n, 0, 0, 1440, 1440);
          a.push(q);
        }
        return a;
      }
      try {
        return [await one(ids, hi, true)];
      } catch (e) {
        if (!e.plan) throw e;
        const a = [];
        for (const [part, k] of e.plan) a.push(await one(part, k));
        return a;
      }
    } finally {
      back();
    }
  };
  let shot = null,
    xids = null,
    job = 0;
  const names = () => {
    turned(); // the title may still be counting
    return all(`#p-${page} section[id]:not(.only)`)
      .filter((e) => !e.hidden && e.querySelector('h1,h2'))
      .map((e) => [
        e.id,
        [...e.querySelectorAll('h1,h2')]
          .map((h) => h.textContent.split('\n')[0])
          .filter(Boolean)
          .slice(0, 2)
          .join(en() ? ', ' : '、'),
      ]);
  };
  // The export window: a page each for pictures, the poster, the friends' page and the complete page, as far as there is one
  const openOut = (k) => {
    const one = page !== 'year',
      own = window.onExport,
      T = [
        ['图片', () => openShot('')],
        !one && cur !== 'all' && WR[cur]?.fin.length && ['海报标题', () => (($('xo').innerHTML = posterBox()), drawPoster(WR[cur]))],
        own && ['给朋友看的网页', () => ($('xo').innerHTML = `<p>${X('给朋友说明')}</p><button class="play" id="xf">${X('选书导出')}</button>`)], // prettier-ignore
        own && ['完整网页', () => ($('xo').innerHTML = `<p>${X('导出说明')}</p>${Mine.pick()}<button class="play" id="xh">${X('导出')}</button><p class="sub" id="xhs" role="status"></p>`)], // prettier-ignore
      ].filter(Boolean);
    job++;
    shot = null;
    xd.innerHTML = `<div class="hd"><h2 id="xt">${X('导出')}${one ? (en() ? ': ' : '：') + X(EVERY[page]) : ''}</h2><button data-x>${X('关闭')}</button></div>${T.length > 1 ? `<div class="sw" role="group" aria-label="${X('导出')}">${T.map(([n]) => `<button data-xt="${n}" aria-pressed="${n === k}">${X(n)}</button>`).join('')}</div>` : ''}<div id="xo"></div>`;
    if (!xd.open) xd.showModal();
    xd.scrollTop = 0;
    T.find(([n]) => n === k)[1]();
  };
  const openShot = (id) => {
    const sh = page === 'shelf' || page === 'notes',
      sq = page === 'year',
      one = id || sh,
      N = names();
    const nine =
      !one &&
      sq &&
      S.xl === 's' &&
      NINE.filter((i) => N.some((n) => n[0] === i) && (i !== 'pick' || S.xq || picks.some((p) => p.k === 't'))).slice(0, 9);
    xids = id ? [id] : sh ? null : nine || N.map((n) => n[0]);
    const pv = (page === 'shelf' ? SHELF : !sq || cur === 'all' ? ys.flatMap((y) => WR[y].fin) : WR[cur]?.fin || []).filter(
      (b) => b.sec,
    ).length;
    $('xo').innerHTML =
      `<div class="xg"><div class="ops">${sh ? '' : `<label class="li">${X('放哪些')}<select id="xw"><option value="">${X('全部板块')}</option>${N.map((n) => `<option value="${n[0]}"${n[0] === id ? ' selected' : ''}>${E(n[1])}</option>`).join('')}</select></label>`}${sl(
        'xl',
        '排版',
        [['m', '手机'], ['w', '电脑'], ...(sq ? [['s', one ? '方图' : '九张方图']] : [])],
      )}${sq || page === 'notes' ? sw('xq', '放划线') : ''}${pv ? sw('xv', '放私密书', S.priv ? X('放私密书说明', { 本数: pv }) : '') : ''}${one ? '' : `<details><summary>${X('自己挑')}</summary>${N.map((n) => `<label class="ck"><input type="checkbox" data-id="${n[0]}"${xids.includes(n[0]) ? ' checked' : ''}>${E(n[1])}</label>`).join('')}</details>`}<div id="xs"${web && !dl ? ' hidden' : ''}></div><p id="xe" class="er" role="alert"></p></div><div class="ph" id="xp" tabindex="0" aria-label="${X('预览')}" aria-live="polite"></div></div>`;
    sync();
    make();
  };
  const out = () => all('.pgs :checked', xd).map((e) => e.value); // the pages that go into the file
  let chain = Promise.resolve();
  const make = () => {
    const id = ++job;
    shot = null;
    $('xs').innerHTML = `<button class="play" disabled>${X('存成图片')}</button>`;
    $('xe').textContent = '';
    $('xp').innerHTML = `<p class="sub">${X('正在生成')}</p>`;
    chain = chain.then(async () => {
      if (id !== job || !xd.open || !$('xp')) return;
      await new Promise((r) => setTimeout(r, 60));
      try {
        const L = await snap(xids),
          B = [];
        for (const c of L) {
          const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92));
          if (!b || !c.getContext('2d').getImageData(2, 2, 1, 1).data[3]) throw Error('blank');
          B.push(b);
          c.removeAttribute('style');
        }
        if (id !== job) return;
        const square = S.xl === 's' && page === 'year';
        shot = B.map((b, i) => [
          b,
          `reading-${page === 'year' ? cur : page}${B.length > 1 ? '-' + (i + 1) : ''}${xids?.length === 1 || square ? '-' + xids[i] : ''}.jpg`,
        ]);
        $('xp').replaceChildren(...L);
        const pic = square && B.length > 1;
        $('xp').classList.toggle('grid', pic);
        $('xs').innerHTML = (pic ? [0] : shot)
          .map(
            (_, i) =>
              `<button class="play" data-sv="${pic ? 'all' : i}">${pic ? X('存几张', { 张数: B.length }) : B.length > 1 ? X('存第几张', { 第几: i + 1, 张数: B.length }) : X('存成图片')}</button>`,
          )
          .join('');
      } catch (e) {
        if (id === job && $('xp')) {
          $('xp').innerHTML = '';
          $('xe').textContent = txt(e?.message === 'none' ? '这节没有内容' : '没生成');
        }
      }
    });
  };
  xd.addEventListener('change', (e) => {
    const t = e.target;
    if (t.closest('.pgs')) {
      $('xh').disabled = !out().length;
      return ($('xhs').textContent = out().length ? '' : txt('至少一页'));
    }
    if (t.id === 'xw') {
      openShot(t.value);
      return $('xw').focus();
    }
    if (t.dataset.o) put(t.dataset.o, t.type === 'checkbox' ? +t.checked : t.value);
    if (t.dataset.o === 'xl' && xids?.length !== 1) return openShot('');
    if (t.dataset.id) xids = [...xd.querySelectorAll('[data-id]:checked')].map((i) => i.dataset.id);
    make();
  });
  xd.addEventListener('click', (e) => {
    if (e.target.dataset.xt) {
      openOut(e.target.dataset.xt);
      return xd.querySelector('[data-xt][aria-pressed="true"]').focus();
    }
    if (e.target.id === 'xh') onExport(e.target, $('xhs'), null, false, out());
    if (e.target.id === 'xf') onFriend();
    const b = e.target.closest('[data-sv]');
    if (!b || !shot) return;
    const all = b.dataset.sv === 'all';
    (async () => {
      const files = shot.map(([d, name]) => new File([d], name, { type: d.type }));
      if (all && !web && matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files }))
        // on a phone the share sheet puts them all into the photo album at once
        try {
          return await navigator.share({ files });
        } catch (e) {
          if (e.name === 'AbortError') return;
        }
      for (const s of all ? shot : [shot[+b.dataset.sv]]) {
        await saveImg(...s, $('xe'));
        if ($('xe').textContent) break;
        await new Promise((r) => setTimeout(r, 400)); // a browser drops downloads that come all at once
      }
    })();
  });
  xd.addEventListener('close', () => {
    if (xd.open) return;
    job++;
    shot = null;
    xd.innerHTML = '';
  });
  $('bl').onclick = () => openOut('图片');
  if (GUEST) {
    root.classList.add('guest');
    $('bl').remove();
  }
  // What export.js asks about when it makes a page for friends
  window.Mine = {
    S,
    // which pages go into a file, all of them unless some were picked before
    pick: (on = PAGE) =>
      `<fieldset class="pgs"><legend>${X('放哪些页面')}</legend>${PAGE.map((p) => `<label class="ck"><input type="checkbox" value="${p}"${on.includes(p) ? ' checked' : ''}>${X(EVERY[p])}</label>`).join('')}</fieldset>`,
    placed,
    cv,
    // web novels and private books count as shown even while a setting leaves them off this page: export.js asks about each
    shown: (b) => !hid(b.i) && (S.audio || !b.au),
    // books that stay out unless picked, the ones read last first; done: finished
    books: () => {
      const all = new Map(),
        add = (b, done) => {
          const o = all.get(b.i);
          if (o) o.done ||= done;
          else if (Export.kind(b) && Mine.shown(b)) all.set(b.i, { ...from(b), done });
        };
      [...window.SHELF].sort((a, b) => b.u.localeCompare(a.u)).forEach((b) => add(b, b.pg >= S.fin));
      Object.values(RAW).forEach((W) => (W.fin.forEach((b) => add(b, true)), W.road.forEach((b) => add(b, b.pg >= S.fin))));
      return [...all.values()];
    },
    // the highlights and thoughts on show, year by year; hand: picked by the reader, not by the page
    notes: () =>
      [...ys, 'all'].flatMap((y) => {
        const sv = store.get('wr-pick-' + y, []);
        if (y === 'all' && !sv.length) return [];
        const T = noted(y === 'all' ? [...new Map(ys.flatMap((k) => WR[k].fin).map((b) => [b.i, b])).values()] : WR[y].fin);
        return (T.length < 3 ? [] : chosen(T, sv)).map((p) => ({
          ...p,
          y,
          hand: sv.includes(p),
          b: ALL[p.i],
          t: texts(ALL[p.i], p.k)[p.x],
        }));
      }),
  };
  // Everything written only once has to be written again when the language changes
  const words = () => {
    LANG = pickLang(S.lang);
    root.lang = LANGS[LANG][0];
    document.title = txt('网页标题');
    all('#nav a').forEach((a) => (a.hidden = PAGE.length < 2 || !PAGE.includes(a.hash.slice(1))));
    document.querySelectorAll('[data-text]').forEach((e) => (e.textContent = txt(e.dataset.text)));
    document.querySelectorAll('[data-aria]').forEach((e) => e.setAttribute('aria-label', txt(e.dataset.aria)));
    document.querySelectorAll('.acts [data-aria]').forEach((e) => (e.title = txt(e.dataset.aria))); // narrow headers show icons only
    const o = en() ? 'zh' : 'en';
    $('lg').textContent = en() ? '中文' : 'EN';
    $('lg').dataset.lg = o;
    $('lg').lang = LANGS[o][0];
    $('lg').setAttribute('aria-label', LANGS[o][1]);
    panel();
    sync();
    document.dispatchEvent(new Event('words'));
  };
  const go = () => {
    const h = location.hash.slice(1);
    page = PAGE.includes(h) ? h : PAGE[0]; // the name of a section opens the year it is in
    Object.keys(EVERY).forEach((p) => ($('p-' + p).hidden = p !== page));
    $('yr').hidden = $('ix').hidden = $('bp').hidden = page !== 'year';
    all('#nav a').forEach((a) => (a.hash === '#' + page ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    scrollTo(0, 0);
    if (root.matches('.tour')) stop();
    if (page === 'years') {
      lay();
      lit();
    } else Object.keys(LIT).forEach(rest);
    if (page === 'year') Atlas.redraw();
    else Atlas.stop();
    soon();
  };
  // On a phone the back gesture closes the window on top instead of leaving the page. An open window has an entry in the
  // history, and takes it away again when it is closed with its button. This covers the windows of setup.js and export.js too
  if (matchMedia('(pointer: coarse)').matches) {
    let held = false;
    const open = () => all('dialog[open]');
    new MutationObserver(() => {
      const n = open().length;
      if (n && !held) history.pushState({ win: 1 }, '');
      if (!n && held && history.state?.win) history.back();
      held = !!n;
    }).observe(document.body, { subtree: true, attributeFilter: ['open'] });
    addEventListener('popstate', () => {
      if (!held) return;
      held = false; // if another window is still open below, the observer adds a new entry for it
      open().at(-1)?.close();
    });
  }
  look();
  words();
  Atlas.set(S.hop, S.hold);
  pages();
  Themes.start();
  addEventListener('hashchange', go);
  document.addEventListener('data', () => {
    root.classList.add('still');
    const none = !ys.some((y) => WR[y].fin.length);
    take();
    calc();
    if (none) cur = start(); // the first finished books have come
    words();
    again();
    seek();
    setTimeout(() => root.classList.remove('still'), 400);
  });
  go();
  seek();
  const T = $('tip'),
    st = (e, x, y) => {
      T.replaceChildren();
      const b = document.createElement('b');
      b.textContent = e.dataset.tip;
      T.append(b, e.dataset.lab || '');
      T.hidden = false;
      T.style.left = Math.min(x + 12, innerWidth - T.offsetWidth - 8) + 'px';
      T.style.top = Math.max(8, y - T.offsetHeight - 12) + 'px';
    };
  addEventListener('pointermove', (e) => {
    const t = e.target.closest?.('[data-tip]');
    t && !document.querySelector('dialog[open]') ? st(t, e.clientX, e.clientY) : (T.hidden = true);
  });
  addEventListener('focusin', (e) => {
    const t = e.target.closest('[data-tip]');
    if (t && t.matches(':focus-visible')) {
      const r = t.getBoundingClientRect();
      st(t, r.left, r.top + 20);
    }
  });
  addEventListener('focusout', () => (T.hidden = true));
}
