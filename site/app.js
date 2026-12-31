// With no data nothing is drawn; setup.js asks for the key (only on the reader's own computer)
if (window.WR && Object.keys(WR).length) {
  const $ = (i) => document.getElementById(i),
    X = (k, o) => E(txt(k, o)),
    GUEST = window.GUEST, // a page made for friends (export.js): to look at, nothing to change or fetch
    E = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'),
    N = (n) => n.toLocaleString(LANGS[LANG][0]);
  // Everything taken from data.js. While an update runs, setup.js puts new data in place and fires 'data'
  let RAW, ys, POOL;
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
  let WR, ALL, SHELF, YEARS, IDX;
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
    dlg.close();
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
    if (dlg.contains(t)) {
      dlg.close();
      open(t.dataset.i);
    } else t.value = place(from(POOL.find((b) => b.i === t.dataset.i)));
  });
  const dlg = $('dlg'),
    thought = (t) =>
      `<article>${t.q ? `<blockquote><span>${E(t.q)}</span></blockquote>` : ''}<p class="say">${E(t.c)}</p><small>${full(t.d)}</small></article>`;
  const open = (i) => {
    const b = ALL[i];
    if (!b) return;
    const F = [
      b.s && ['开始', full(b.s)],
      b.d && b.pg == null && ['读完', full(b.d)],
      b.m && ['花了', hm(b.m)],
      b.q && ['读了', of('几天', b.q)],
      b.z && !comic(b) && ['字数', chars(b, b.z)],
      pace(b) && ['每分钟', chars(b, pace(b))],
      b.g && ['作者国籍', place(b)],
      b.pg != null && b.st !== 3 && ['读到', b.pg + '%'],
      b.n && ['笔记', comma(of('几条划线', b.n), b.r && of('几条想法', b.r))],
    ].filter(Boolean);
    $('dc').innerHTML =
      `<div class="bd">${cv(b)}<div><h2 id="dt">${E(b.t)}</h2><p>${E(b.a)}</p>${b.zt && (b.zt !== b.t || b.za !== b.a) ? `<p class="zh" lang="zh-CN">${E(`${b.zt}　${b.za}`)}</p>` : ''}<div class="facts">${F.map((f) => `<span>${X(f[0])}<b>${E(f[1])}</b></span>`).join('')}</div>${b.near ? `<p style="margin-top:12px">${X('算读完', { 进度: S.fin })}</p>` : ''}${b.l ? `<p style="margin-top:12px"><a href="${E(b.l)}" target="_blank" rel="noopener">${X('打开微信读书')}</a></p>` : ''}${GUEST ? '' : `<button class="hide" data-h="${b.i}">${X('隐藏这本')}</button>`}${b.a && !b.au && !GUEST ? `<details class="wh"><summary>${X('改作者国家')}</summary>${askWhere(b)}</details>` : ''}${en() && !b.au && !GUEST ? `<details class="wh" data-i="${E(b.i)}"><summary>${X('改英文名')}</summary>${askName(b.i, b.t, '书名')}${b.a ? askName('@' + Who.key(b.za), b.an ?? Who.first(b.a), '作者') : ''}</details>` : ''}</div></div>${
        b.th?.length
          ? `<div class="th">${GUEST ? '' : `<h3>${X('想法条数', { 条数: b.th.length })}</h3>`}${b.th
              .slice()
              .sort((x, y) => x.d.localeCompare(y.d))
              .map(thought)
              .join('')}</div>`
          : b.r != null && !GUEST
            ? `<div class="th"><p>${b.r ? X('想法没取到', { 条数: b.r }) : X('没写想法')}</p></div>`
            : ''
      }`;
    dlg.showModal();
    dlg.scrollTop = 0;
  };
  const group = (k, n, l) => {
    $('dc').innerHTML =
      `<div class="bd" style="grid-template-columns:150px minmax(0,1fr)">${Stamps.svg(n, l.length, l.find((b) => b.d)?.d, k === 'p')}<div><h2 id="dt">${X(n)}</h2><p>${X('弹窗本数', { 本数: l.length })}</p></div></div><div class="th"><div class="wall">${tiles(l)}</div></div>`;
    dlg.showModal();
    dlg.scrollTop = 0;
  };
  $('dx').onclick = () => dlg.close();
  dlg.onclick = (e) => {
    if (e.target === dlg) dlg.close();
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-b]');
    if (b) open(b.dataset.b);
  });
  // Card beside the map
  Atlas.onPick((s) => {
    const b = s.b;
    $('now').innerHTML = b
      ? `<div class="bk1">${cv(b)}<div><button class="t" data-b="${b.i}">${E(b.t)}</button><p>${E(b.a)}</p><p>${E(place(b))}</p><p>${b.d ? X('卡片读完日期', { 日期: cur === 'all' ? full(b.d) : md(b.d) }) : X('卡片没有日期')}</p></div></div>`
      : s.n
        ? `<h3>${X('卡片国家', { 国家: txt(s.n), 本数: s.l.length })}</h3><p>${E(listed([...new Set(s.l.map((b) => b.a))].slice(0, 6)))}</p><div class="mini">${s.l.map((b) => `<button data-b="${b.i}" aria-label="${E(b.t)}" ${tip(b.t, md(b.d))}>${cv(b)}</button>`).join('')}</div>`
        : `<p>${X('没有读完的书')}</p>`;
  });
  const cols = (a) => {
    const x = Math.max(...a.map((r) => r.v), 1),
      o = a.map((r) => r.v).sort((p, q) => p - q);
    return `<div class="cols">${a.map((r) => `<div tabindex="0" ${tip(r.t ?? of('几小时', r.v), r.l)}><em>${r.s ?? (r.v >= 1 ? Math.round(r.v) : '')}</em><b style="height:${(r.v / x) * 88}%;background:var(--g${Math.floor((o.indexOf(r.v) * 3) / o.length)})"></b></div>`).join('')}</div><div class="ax">${a.map((r) => `<span>${r.x}<small>${!r.f ? '' : en() && a.length > 6 ? r.f : of('几本', r.f)}</small></span>`).join('')}</div>`;
  };
  const bar = (a, c) => {
    const x = Math.max(...a.map((r) => r.v), 1);
    return `<div class="rows">${a.map((r) => `<${r.i ? `button data-b="${r.i}"` : 'div'} class="row${c ? '' : ' nc'}">${c ? cv(r.b) : ''}<span><span class="n">${E(r.n)}</span><span class="br" style="width:${(r.v / x) * 100}%"></span></span><span class="v">${r.s}</span></${r.i ? 'button' : 'div'}>`).join('')}</div>`;
  };
  const sec = (id, cls, h, sub, body) =>
    `<section id="${id}" class="${cls}"><div class="in"><h2>${h}</h2>${sub ? `<p class="sub">${sub}</p>` : ''}${body}</div></section>`;
  // Chapter headings; the first chapter's heading is the line above the map
  const chap = (id, k, body = '') =>
    `<section id="${id}" class="chap${body ? '' : ' only'}"><div class="in"><h2>${X(k)}</h2>${body}</div></section>`;
  const tot = (W) => W.fin.length + (W.unknown || 0);
  const lvl = (b) => b.r * 2 + b.n;
  const tiles = (l) =>
    l
      .map(
        (b) =>
          `<button data-b="${b.i}">${cv(b)}<span class="t">${E(b.t)}</span><small>${b.d ? b.d.replace(/-/g, '.') : X('没有日期')}</small></button>`,
      )
      .join('');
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
  const digits = (y, fin) => {
    const s = slots(y, fin);
    let i = 0;
    return [...String(y)]
      .map(
        (c) =>
          `<div class="dg">${[...DG[c]]
            .map((v) => {
              if (v === '0') return '<s></s>';
              const b = s[i++];
              return b ? `<i data-b="${b.i}" ${tip(b.t, md(b.d))} style="--d:${i * 22}ms">${cv(b)}</i>` : '<i class="e"></i>';
            })
            .join('')}</div>`,
      )
      .join('');
  };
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
  // Poster: always light, saved as a 1080×1620 picture
  let pc = 1,
    dl = null;
  const web = !!window.claude?.use;
  const posterSec = (y) =>
    `<section id="poster" class="pale"><div class="in"><h2>${X('海报标题')}</h2><div class="po"><canvas id="pv" width="1080" height="1620" role="img"></canvas><i class="e" id="pb" hidden></i><div class="pctl"><div class="opt" role="group" aria-label="${X('海报标题')}"><button data-pc="1">${X('带封面')}</button><button data-pc="0">${X('不带封面')}</button></div><button class="play" id="ps"${web && !dl ? ' hidden' : ''}>${X('存成图片')}</button><p id="pe" class="sub" role="status"></p></div></div></div></section>`;
  let pr = 0;
  const drawPoster = async (W) => {
    const id = ++pr,
      c = $('pv'),
      x = c.getContext('2d'),
      y = W.year,
      s = slots(y, W.fin),
      w = 93,
      h = 134,
      g = 8,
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
    if (id !== pr) return;
    const blank = ['backgroundColor', 'borderLeftColor'].map((k) => getComputedStyle($('pb'))[k]);
    x.fillStyle = '#f4f4f2';
    x.fillRect(0, 0, 1080, 1620);
    let i = 0;
    [...String(y)].forEach((ch, k) =>
      [...DG[ch]].forEach((v, j) => {
        if (v === '0') return;
        const px = x0 + (k % 2) * (3 * w + 2 * g + G) + (j % 3) * (w + g),
          py = y0 + (k >> 1) * (5 * h + 4 * g + G) + Math.floor(j / 3) * (h + g),
          q = i++;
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
      }),
    );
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
        if (d && $('ps')) $('ps').hidden = false;
        if (d && $('xs')) $('xs').hidden = false;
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
        ? `<blockquote><span>${E(t)}</span></blockquote>`
        : `${t.q ? `<blockquote><span>${E(t.q)}</span></blockquote>` : ''}<p class="say">${E(t.c)}</p>`;
    c.querySelector('.tx').scrollTop = 0;
    c.querySelector('.ft').style.display = GUEST && a.length < 2 ? 'none' : '';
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
            `<button data-set="${j},${x}" aria-pressed="${x === p.x}" style="text-align:left;padding:12px 14px;line-height:1.6">${E(p.k === 'h' ? t : t.c.length > 120 ? t.c.slice(0, 120) + '…' : t.c)}</button>`,
        )
        .join('')}</div>`;
    dlg.showModal();
    dlg.scrollTop = 0;
  };
  const setPick = (j, o) => {
    Object.assign(picks[j], o);
    store.set('wr-pick-' + py, picks);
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
              `<div><p>${r[0]}</p><b>${N(r[1])}<small>${E(r[2](r[1]))}</small></b>${r[3] != null ? `<p>${X('去年', { 年: y - 1, 数: N(r[3]), 单位: r[2](r[3]) })}</p>` : ''}</div>`,
          )
          .join('')}</div>`,
      ),
    );
    const P = ['24%', '46%', '72%', '100%'],
      lv = (m) => (m < 30 ? 0 : m < 60 ? 1 : m < 120 ? 2 : 3),
      fd = {};
    fin.forEach((b) => b.d && (fd[b.d] ??= []).push(b));
    if (has) {
      const mx = W.days.reduce((a, b) => (b[1] > a[1] ? b : a));
      out.push(
        sec(
          'cal',
          'pale',
          X('日历标题'),
          X('日历说明', { 平均: W.avg, 日期: md(mx[0]), 时长: hm(mx[1]) }),
          `<div class="cal" role="img" aria-label="${y} ${X('日历标题')}">${Array.from(
            { length: 12 },
            (_, m) =>
              `<div><span>${month(m + 1)}</span>${W.days
                .filter((d) => +d[0].slice(5, 7) === m + 1)
                .map((d) =>
                  d[0] > W.asOf || !d[1]
                    ? '<i class="off"></i>'
                    : `<i${fd[d[0]] ? ' class="f"' : ''} style="--p:${P[lv(d[1])]}" ${tip(hm(d[1]), comma(md(d[0]), fd[d[0]] && txt('读完') + ' ' + fd[d[0]].map((b) => quoted(b.t)).join(' ')))}></i>`,
                )
                .join('')}</div>`,
          ).join(
            '',
          )}</div><div class="key2">${['不到 30 分钟', '30 到 60 分钟', '1 到 2 小时', '2 小时以上'].map((t, i) => `<span><b style="background:color-mix(in srgb,var(--g2) ${P[i]},var(--paper))"></b>${X(t)}</span>`).join('')}<span><b style="background:var(--done)"></b>${X('日历读完')}</span></div>`,
        ),
      );
    }
    draw([pass(fin, W), authorSec(y, fin), ...out, timeSec(W), ...books(W, fin), y === ys[0] && daySec(), fin.length && posterSec(y)]);
    after(W);
  };
  // Below the highlights the ground alternates, whichever of those sections there are
  const draw = (a) => {
    $('body').innerHTML = a.filter(Boolean).join('');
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
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-v]');
    if (!b) return;
    const id = b.closest('section').id,
      w = b.closest('.vw');
    V[id] = b.dataset.v;
    store.set('wr-view', V);
    w.innerHTML = PART[id]();
    fit();
    w.querySelector('[data-v][aria-pressed="true"]').focus({ preventScroll: true });
  });
  // Hours and characters, by month and by year
  const timeSec = (W) => {
    const y = W.year,
      many = y === 'all',
      byM = (f) => Array.from({ length: 12 }, (_, m) => W.fin.filter((b) => +b.d.slice(5, 7) === m + 1).reduce((s, b) => s + f(b), 0)),
      fm = many ? [] : byM(() => 1),
      mon = (a, o) => cols(a.map((v, m) => ({ v, l: month(m + 1), x: en() ? month(m + 1) : m + 1, f: fm[m], ...o?.(v) }))),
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
          half('历年标题', X('历年说明'), cols(Y.map((r) => ({ v: r.h, l: r.y, x: r.y, f: r.f })))),
        ) +
        `<details><summary>${X('看表格')}</summary><div class="two">${many ? '' : `<table><tr>${['月份', '小时', '读完'].map((h) => `<th>${X(h)}</th>`).join('')}</tr>${W.months.map((v, m) => `<tr><td>${month(m + 1)}</td><td>${v}</td><td>${fm[m]}</td></tr>`).join('')}</table>`}<table><tr>${['年份', '小时', '读完', '天数'].map((h) => `<th>${X(h)}</th>`).join('')}</tr>${YEARS.map((r) => `<tr><td>${r.y}</td><td>${r.h}</td><td>${r.f}</td><td>${r.d}</td></tr>`).join('')}</table></div></details>`,
      多少字:
        L.length > 0 &&
        (() =>
          two(
            zm && half('每月字数', lines(X('每月字数说明'), !own && X('字数去网文')), mon(zm, say)),
            half(
              '历年字数',
              X(!own ? '字数说明' : S.web ? '不含英文书' : '字数去网文'),
              cols(L.map((r) => ({ v: r.w, l: r.y, x: r.y, ...say(r.w) }))),
            ),
          )),
    });
    return `<section id="time"><div class="in"><h2>${X(many ? '历年' : '每月和历年')}</h2>${body}</div></section>`;
  };
  // Stamps: one entry stamp per country. Provinces are the breakdown of the China stamp and stay folded under it
  let FIN = [];
  const by1 = (l, k) => {
    const m = new Map();
    l.forEach((b) => {
      if (b[k]) m.set(b[k], [...(m.get(b[k]) || []), b]);
    });
    return [...m];
  };
  const pass = (fin, W) => {
    FIN = fin;
    const G = by1(fin, 'g'),
      Q = by1(fin, 'p');
    const nx = next(W);
    if (!G.length) return nx && sec('next', 'pale', nx[0], nx[1], nx[2]);
    const btn =
      (k) =>
      ([n, l], i) =>
        `<button data-st="${k}" data-n="${E(n)}" aria-label="${E(comma(txt(n), of('几本', l.length)))}">${Stamps.svg(n, l.length, l.find((b) => b.d)?.d, k === 'p', i)}</button>`;
    const cn = G.find((g) => g[0] === '中国'),
      un = cn ? cn[1].filter((b) => !b.p).length : 0,
      op = G.length < 3,
      lab = (o) => txt(o ? '收起省份' : '展开省份', { 省份数: Q.length });
    const cell = (g, i) =>
      g === cn && Q.length
        ? `<div class="cn">${btn('g')(g, i)}<button id="unf" aria-expanded="${op}" aria-controls="fold">${E(lab(op))}</button></div><div class="fold" id="fold"${op ? '' : ' hidden'}><div class="stamps pv">${Q.map(btn('p')).join('')}</div>${un ? `<p>${X('省份没标', { 本数: un })}</p>` : ''}</div>`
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
    const o = $('fold').hidden;
    $('fold').hidden = !o;
    b.setAttribute('aria-expanded', o);
    b.textContent = txt(o ? '收起省份' : '展开省份', { 省份数: $('fold').querySelectorAll('[data-st]').length });
    notch();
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
  // Finished books, one cover each, stacked by month, hours, length and so on.
  // of = the books a view can place, l = the labels, at = which one a book belongs to, v and s = its value as a number and in words
  const heaps = (W, fin) => {
    const many = W.year === 'all',
      tight = (s) => s.replace(/([\u4e00-\u9fff]) (?=[\u4e00-\u9fff])/g, '$1'),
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
      num = [1, 25, 50, 100],
      gap = [8, 31, 365],
      wan = (n) => (en() ? n / 1e3 : n / 1e4),
      fast = zh.filter(pace),
      step = (b) => Math.min(10, Math.floor(pace(b) / 100)), // one for every 100 characters a minute; everything from 1000 up shares the last
      lo = Math.min(...fast.map(step)),
      hi = Math.max(...fast.map(step)),
      sum = (k) => fast.reduce((s, b) => s + b[k], 0),
      long = (b) => dno(b.d) - dno(b.s),
      kinds = Object.entries(Object.groupBy(fin, (b) => b.c))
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
        l: [txt('没有'), ...num.slice(1).map((v, i) => `${num[i]}–${of('几条', v - 1)}`), tight(txt('以上', { n: of('几条', 100) }))],
        at: (b) => at(num, b.n + b.r),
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
    return part(
      'fin',
      Object.fromEntries(
        Object.entries(R)
          .filter(([, q]) => q && (!q.v || (q.of || fin).length > 2) && !(q.no?.length > fin.length / 3))
          .map(([k, q]) => [k, show(q)]),
      ),
    );
  };
  // Covers as large as fit, so that the tallest stack stays within the window. If small covers are not enough, fuller stacks get wider
  const fit = () => {
    const h = document.querySelector('.heap');
    if (!h) return;
    h.style.gridTemplateColumns = '';
    for (const w of [54, 47, 40]) if ((h.style.setProperty('--cw', w + 'px'), h.offsetHeight <= 560)) return;
    h.style.gridTemplateColumns = [...h.children]
      .map((b) => `minmax(0, ${Math.max(1.6, Math.sqrt(b.querySelectorAll('button').length))}fr)`)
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
    if (T.length >= (GUEST ? 1 : 3)) {
      py = y;
      picks = chosen(T, store.get('wr-pick-' + y, []));
      out.push(
        sec(
          'pick',
          'pale',
          X('划线标题'),
          X('划线说明'),
          `<div class="pick">${picks.map((p, j) => `<article id="pk${j}" data-pk="${j}"><div class="hd"><div class="cvw"></div><div><select aria-label="${X('换一本书')}">${T.map((b) => `<option value="${b.i}">${E(b.t)}</option>`).join('')}</select><p class="sm"></p></div></div><div class="seg2" role="group" aria-label="${X('划线标题')}"><button data-k="t">${X('想法')}</button><button data-k="h">${X('划线')}</button></div><div class="tx"></div><div class="ft"><button data-go="-1" aria-label="${X('上一条')}">←</button><button data-go="1" aria-label="${X('下一条')}">→</button><span></span>${GUEST ? '' : `<button data-all="1">${X('全部列出')}</button>`}</div></article>`).join('')}</div>`,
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
          `<div class="two" style="gap:0 64px">${[0, 1]
            .map(
              (h) =>
                `<div class="rows">${W.road
                  .filter((_, i) => i % 2 === h)
                  .map(
                    (b) =>
                      `<button class="row" data-b="${b.i}">${cv(b)}<span><span class="n">${E(b.t)}</span><span class="track"><span class="br" style="width:${b.pg}%"></span></span></span><span class="v">${b.pg}%</span></button>`,
                  )
                  .join('')}</div>`,
            )
            .join('')}</div>`,
        ),
      );
    return out;
  };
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
      .map((b) => {
        const s = dno(b.s);
        return `<button class="sr" data-b="${b.i}">${cv(b)}<span class="nm"><strong>${E(b.t)}</strong><small>${X('跨度', { 时间: ago(b.n), 天数: b.q || b.ds.length })}</small></span><span class="tk">${grid}<u style="left:${x(s)}%;width:${(b.n / N) * 100}%"></u>${runs(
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
  // Authors: one row for anyone read twice or more; light = earlier years, dark = this year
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
      mx = Math.max(1, ...A.map((a) => a.b.length));
    if (!L.length) return '';
    const rest = one.length
      ? `<p class="sub wide">${one.length > 40 ? X('作者其余多年', { 人数: one.length }) : X('作者其余', { 人数: one.length, 名字: listed(one) })}</p>`
      : '';
    return sec(
      'au',
      'pale',
      X('作者标题'),
      many || !A.length ? '' : X('作者说明'),
      `<div class="aus">${A.map((a) => {
        let p = 0;
        return `<div class="ar"><h3>${E(a.n)}<span>${of('几本', a.b.length)}</span></h3><div class="ab" style="width:${(a.b.length / mx) * 100}%">${a.b.map((b) => `<i${many || b[1] === y ? ' class="n"' : ''}></i>`).join('')}</div><div class="ac">${a.b
          .map(([b, k]) => {
            const t = k !== p ? k : '';
            p = k;
            return `<button data-b="${b.i}" aria-label="${E(b.t)}" ${tip(b.t, k)}>${cv(b)}<small${k === y ? ' class="on"' : ''}>${t || '&nbsp;'}</small></button>`;
          })
          .join('')}</div></div>`;
      }).join('')}</div>${rest}`,
    );
  };
  // On this day: what was read and written on the same date in earlier years
  const RANK = { 在读: 0, 写了想法: 1, 画了线: 1, 翻开: 2, 读完: 3 },
    iso = (d) => new Date(d * 864e5).toISOString().slice(0, 10);
  let day = new Date();
  const more = new Set();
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
  };
  const daySec = () =>
    sec(
      'day',
      'pale',
      X('那年标题'),
      '',
      `<div class="dn"><button data-dn="-1" aria-label="${X('前一天')}">←</button><button id="dp" popovertarget="days" aria-label="${X('选日子')}"><b id="dd" aria-live="polite"></b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v14H4zM4 10.5h16M8 3.5V7m8-3.5V7"/></svg></button><button data-dn="1" aria-label="${X('后一天')}">→</button><button data-dn="0" id="d0">${X('回到今天')}</button></div><div class="dc" id="days" popover></div><div id="ty"></div>`,
    );
  const dkey = (m, d) => `${m + 1}`.padStart(2, '0') + '-' + `${d}`.padStart(2, '0'),
    past = (k) => Object.keys(IDX[k] || {}).filter((y) => +y < new Date().getFullYear());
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
                f = past(k).some((y) => Object.values(IDX[k][y].b).includes('读完')),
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
        w = Math.min(336, innerWidth - 32);
      dayAt = new Date(day);
      pickM = false;
      drawDates();
      e.target.style.cssText = `width:${w}px;left:${Math.max(16, Math.min(r.left, innerWidth - w - 16))}px;top:${r.bottom + scrollY + 8}px`;
    },
    true,
  );
  document.addEventListener(
    'toggle',
    (e) => {
      if (e.target.id !== 'days' || e.newState !== 'open') return;
      e.target.querySelector('[tabindex="0"]').focus({ preventScroll: true });
      const over = e.target.getBoundingClientRect().bottom + 12 - innerHeight;
      if (over > 0) scrollBy({ top: over, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    },
    true,
  );
  const drawDay = () => {
    if (!IDX) index();
    const k = dkey(day.getMonth(), day.getDate()),
      n0 = new Date(),
      v = IDX[k] || {},
      Y = past(k).sort().reverse(),
      mx = Math.max(120, ...Y.map((y) => v[y].m));
    $('dd').textContent = md('0000-' + k);
    $('d0').hidden = day.getMonth() === n0.getMonth() && day.getDate() === n0.getDate();
    $('ty').innerHTML =
      Y.map((y) => {
        const { m, b, t, h } = v[y],
          bs = Object.entries(b).sort((a, c) => RANK[c[1]] - RANK[a[1]]),
          l = (x) => Math.abs((x[1].c || '').length - 60),
          T = [...t].sort((a, c) => l(a) - l(c)),
          op = more.has(y + k),
          sh = op ? T : T.slice(0, 1);
        return `<div class="ty"><div><b>${y}</b>${m ? `<span class="mb" style="width:${(m / mx) * 100}%"></span><small>${X('那年时长', { 时长: hm(m) })}</small>` : ''}</div><div>${
          bs.length
            ? `<div class="bk">${bs
                .slice(0, op ? 99 : 6)
                .map(([i, g]) => `<button data-b="${i}">${cv(ALL[i])}<span>${E(ALL[i].t)}<em>${X(g)}</em></span></button>`)
                .join('')}</div>`
            : ''
        }${sh.length ? `<div class="tq">${sh.map(([b, t]) => `<div>${t.q ? `<q>${E(t.q)}</q>` : ''}<p class="say">${E(t.c)}</p><small>${E(b.t)}</small></div>`).join('')}${T.length > 1 && !op ? `<button data-more="${y + k}">${X('还有想法', { 条数: T.length - 1 })}</button>` : ''}</div>` : h.length ? `<div class="tq"><div class="hq"><q>${E(h[0][1])}</q><small>${E(h[0][0].t)}</small></div></div>` : ''}</div></div>`;
      }).join('') || `<p class="sub">${X('那年没有')}</p>`;
  };
  document.addEventListener('click', (e) => {
    const n = e.target.closest('[data-dn]'),
      m = e.target.closest('[data-more]'),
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
      day = new Date(2024, dayAt.getMonth(), +dd.dataset.dd);
      $('days').hidePopover();
      drawDay();
    }
    if (n) {
      if (n.dataset.dn === '0') {
        day = new Date();
        $('days').hidePopover();
      } else day.setDate(day.getDate() + +n.dataset.dn);
      drawDay();
    }
    if (m) {
      more.add(m.dataset.more);
      drawDay();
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
    if ($('pv')) drawPoster(W);
  };
  let cur = store.get('wr-year', ys[0]);
  const show = (y) => {
    cur = y;
    store.set('wr-year', y);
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
    const op = y === nx || (y !== 'all' && fin.length > 0),
      t2 = gs ? txt('标题第二行', { 国家数: gs }) : '';
    $('open').hidden = !op;
    if (op) {
      $('yy').innerHTML = digits(y, fin);
      $('yy').setAttribute('aria-label', y);
      $('h1').textContent = y === nx ? '' : txt('开场', { 年: y, 本数: n });
    }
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
    Atlas.load(fin, {
      from: y === 'all' ? ys.at(-1) + '-01-01' : y + '-01-01',
      to: y === 'all' ? ys[0] + '-12-31' : y + '-12-31',
      past: before,
      many: y === 'all' ? ys.slice().reverse() : null,
      cv,
    });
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
    if (location.hash === '#shelf') location.hash = '#year';
    show(y === 'all' ? y : +y);
  };
  const root = document.documentElement;
  // Shelf: covers only; titles show on hover and in the dialog
  const ST = [
      [3, '读完'],
      [2, '在读'],
      [1, '翻过'],
      [0, '没打开'],
      [4, '有声书'],
      [-1, '全部'],
    ],
    SO = [
      ['y', '按读完年份'],
      ['g', '按作者国家'],
      ['u', '按最近阅读'],
      ['n', '按笔记多少'],
    ],
    F = { s: 3, o: 'y', ...store.get('wr-shelf2', {}) },
    P = { g: '', c: '' }, // the country and category picked; both are open again on the next visit
    whole = new Set(); // lists opened to the end
  const tools = () => {
    if (F.s === 4 && !S.audio) F.s = 3;
    ['g', 'c'].forEach((k) => SHELF.some((b) => b[k] === P[k]) || (P[k] = ''));
    $('q').placeholder = txt('搜索框');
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
  const shelf = () => {
    const q = $('q').value.trim().toLowerCase(),
      o = F.o,
      // every number counts the books its button would show, so each group leaves its own choice (`but`) out
      hit = (b, but) =>
        (but === 's' || F.s < 0 || b.st === F.s) &&
        ['g', 'c'].every((k) => k === but || !P[k] || b[k] === P[k]) &&
        (!q || hay(b).includes(q)),
      a = SHELF.filter((b) => hit(b)).sort((x, y) => (o === 'n' ? y.n - x.n : y.u.localeCompare(x.u))),
      at = document.activeElement.dataset.f,
      btn = (k, v, on, name, n) =>
        `<button data-f="${k}:${E(v)}" aria-pressed="${on}"><span>${E(name)}</span>${n == null ? '' : `<small>${n}</small>`}</button>`,
      left = SHELF.filter((b) => hit(b, 's')),
      list = (k, title) => {
        const m = new Map(P[k] ? [[P[k], 0]] : []);
        SHELF.forEach((b) => b[k] && hit(b, k) && m.set(b[k], (m.get(b[k]) || 0) + 1));
        const l = [...m].sort((x, y) => y[1] - x[1]),
          top = whole.has(k) || l.length < 9 ? l : l.filter((x, i) => i < 7 || x[0] === P[k]);
        return `<div role="group" aria-label="${X(title)}"><h3>${X(title)}</h3>${btn(k, '', !P[k], txt('全部'))}${top.map(([v, n]) => btn(k, v, v === P[k], txt(v), n)).join('')}${top.length < l.length ? `<button data-f="m:${k}"><small>${X('还有几个', { n: l.length - top.length })}</small>${arrow('M5 9l7 7 7-7')}</button>` : ''}</div>`;
      };
    store.set('wr-shelf2', F);
    $('fs').innerHTML = ST.filter(([v]) => v !== 4 || SHELF.some((b) => b.st === 4))
      .map(([v, k]) => btn('s', v, v === F.s, txt(k), v < 0 ? left.length : left.filter((b) => b.st === v).length))
      .join('');
    $('fp').innerHTML = list('g', '国家') + list('c', '分类');
    $('op').innerHTML = SO.map(([v, k]) => btn('o', v, v === o, txt(k))).join('');
    $('on').textContent = txt(SO.find((x) => x[0] === o)[1]);
    $('bo').setAttribute('aria-label', comma(txt('排列'), $('on').textContent));
    $('chips').innerHTML = ['g', 'c']
      .filter((k) => P[k])
      .map((k) => `<button data-f="${k}:" aria-pressed="true">${X(P[k])}${arrow('M6 6l12 12M18 6L6 18')}</button>`)
      .join('');
    $('cnt').textContent = !a.length ? txt('没找到') : q || P.g || P.c ? txt('找到', { 本数: a.length }) : '';
    $('cnt').className = a.length ? 'vh' : 'sub'; // the number is already on the tabs
    if (at) {
      const e = [...document.querySelectorAll('#p-shelf [data-f]')].find((e) => e.dataset.f === at && e.offsetParent);
      (e || $('bf')).focus({ preventScroll: true });
    }
    const m = new Map();
    a.forEach((b) => {
      const k =
        b.au && o !== 'u' && o !== 'n'
          ? '有声书'
          : o === 'y'
            ? b.y || (b.st === 3 ? '读完年份不详' : '还没读完')
            : o === 'g'
              ? b.g || '没标国家'
              : '';
      m.set(k, [...(m.get(k) || []), b]);
    });
    const gr = [...m].sort((x, y) =>
      o === 'y' ? (+y[0] || 0) - (+x[0] || 0) : o === 'g' ? (x[0] === '没标国家') - (y[0] === '没标国家') || y[1].length - x[1].length : 0,
    );
    $('books').innerHTML = gr
      .map(
        ([k, l]) =>
          `${k ? `<h2>${X(k)}<small>${of('几本', l.length)}</small></h2>` : ''}<div class="covers">${l.map((b) => `<button data-b="${b.i}" aria-label="${E(comma(b.t, b.a))}" ${tip(b.t, b.a)}>${cv(b)}</button>`).join('')}</div>`,
      )
      .join('');
  };
  $('q').addEventListener('input', shelf);
  $('p-shelf').addEventListener('click', (e) => {
    const f = e.target.closest('[data-f]')?.dataset.f;
    if (!f) return;
    const [k, v] = [f[0], f.slice(2)];
    if (k === 'm') whole.add(v);
    else if (k in P) P[k] = v;
    else F[k] = k === 's' ? +v : v;
    if (k === 'o') $('op').hidePopover();
    shelf();
    if (k === 'm') $('fp').querySelectorAll(`[data-f^="${v}:"]`)[8]?.focus();
  });
  // Both panels open under the buttons, at the right edge
  $('p-shelf').addEventListener(
    'beforetoggle',
    (e) => {
      const r = $('bo').getBoundingClientRect();
      e.target.style.top = r.bottom + scrollY + 6 + 'px';
      e.target.style.right = root.clientWidth - $('fs').getBoundingClientRect().right + 'px';
    },
    true,
  );
  // Settings panel
  const RAMP = ['灰绿', '灰蓝', '灰粉', '灰紫', '灰褐', '灰黑'],
    sd = $('sd'),
    xd = $('xd');
  const look = () => {
    root.dataset.col = S.col;
    S.look ? (root.dataset.look = S.look) : delete root.dataset.look;
  };
  const again = () => {
    const y = scrollY;
    calc();
    show(cur);
    tools();
    shelf();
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
<fieldset><legend>${X('哪些书')}</legend>${sw(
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
    ])}</fieldset>
<fieldset><legend>${X('颜色')}</legend><div class="cs">${RAMP.map((c) => `<button data-c="${c}" data-col="${c}"><span><i></i><i></i><i></i></span>${X(c)}</button>`).join('')}</div><div class="li">${X('深浅')}<span class="sg">${[
      ['', '跟随系统'],
      ['light', '浅色'],
      ['dark', '深色'],
    ]
      .map(([v, n]) => `<button data-lk="${v}">${X(n)}</button>`)
      .join('')}</span></div></fieldset>
<fieldset><legend>${X('地图重放')}</legend>${sl('hop', '点亮方式', [
      ['none', '只点亮'],
      ['dot', '光点'],
      ['plane', '纸飞机'],
    ])}${sl('hold', '每本停留', [
      [1000, '1 秒'],
      [1500, '1.5 秒'],
      [3000, '3 秒'],
    ])}</fieldset>
<p class="er" id="se" role="alert"></p><button id="s0">${X('恢复默认')}</button><div id="sx"></div></div>`;
    $('hq').addEventListener('input', sync);
    $('wq').addEventListener('input', byAuthor);
    $('s0').onclick = () => {
      Object.assign(S, DEF, { hid: S.hid, own: S.own, nm: S.nm, lang: S.lang });
      put('*');
    };
  };
  const sync = () => {
    [sd, xd].forEach((d) =>
      d.querySelectorAll('[data-o]').forEach((e) => (e.type === 'checkbox' ? (e.checked = !!S[e.dataset.o]) : (e.value = S[e.dataset.o]))),
    );
    sd.querySelectorAll('[data-c]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.c === S.col));
    sd.querySelectorAll('[data-lk]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lk === S.look));
    sd.querySelectorAll('[data-lg]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lg === LANG));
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
    $('hq').value = '';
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
      au: [700, 760, '.ar'],
      road: [540, 1100],
      day: [540, 640, '.ty'],
    },
    NINE = ['open', 'map', 'pass', 'cal', 'time', 'fin', 'pick', 'span', 'au', 'day', 'road'];
  const snap = async (ids) => {
    await lib();
    const m = S.xl === 'm',
      sq = S.xl === 's',
      w = sq ? 720 : m ? 540 : 1280,
      hi = m ? 2 : 1.5,
      lo = m ? 1.5 : 1.1,
      shelfOn = !$('p-shelf').hidden,
      el = $(shelfOn ? 'p-shelf' : 'p-year'),
      y0 = scrollY,
      cut = S.priv && !S.xv;
    const back = () => {
      document.querySelectorAll('.html2canvas-container').forEach((f) => f.remove());
      if (cut) {
        S.priv = 1;
        calc();
        show(cur);
        tools();
        shelf();
      }
      if (!shelfOn) Atlas.size();
      root.classList.remove('still');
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
        t.style.setProperty('--u', W / 100 + 'px'); // headings and margins come out the same size in every square
        return e.scrollHeight <= W;
      };
      while (!fit() && W < most) W += 20;
      if (rows) for (let l = [...e.querySelectorAll(rows)]; !fit() && l.length > 1;) l.pop().remove();
      while (!fit() && W < 6000) W = Math.ceil(W * 1.02);
      e.style.height = t.style.height = W + 'px';
      if (k) return;
      throw Object.assign(Error('plan'), { side: W }); // the size is known only now, and html2canvas wants the scale up front
    };
    const layout = (D, t, part, plan, k) => {
      D.documentElement.classList.add('exp');
      if (!S.xq) D.documentElement.classList.add('nq');
      t.querySelectorAll('.pick article').forEach((a) => {
        const h = D.createElement('h3');
        h.textContent = ALL[picks[+a.dataset.pk].i].t;
        a.querySelector('select').replaceWith(h);
      });
      if (sq) return square(D, t, part[0], k);
      if (!shelfOn) {
        const p = D.createElement('p');
        p.className = 'xf';
        p.textContent = txt('图片落款', { 年: cur === 'all' ? txt('从到', { 从: ys.at(-1), 到: ys[0] }) : cur });
        t.append(p);
      }
      if (!plan) return;
      const H = (e) => e.getBoundingClientRect().height,
        all = H(t);
      if (all <= fits(w, hi)) return;
      const e = Error('plan');
      if (all <= fits(w, lo) || !part || part.length < 2) {
        let q = hi;
        while (q > 0.3 && all > fits(w, q)) q -= 0.02;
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
          (e.tagName === 'SECTION' && !shelfOn && !want(e, part)),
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
    root.classList.add('still'); // .still turns transitions off, or the map is caught halfway through changing colour
    try {
      if (cut) {
        S.priv = 0;
        calc();
        show(cur);
        tools();
        shelf();
      }
      if (!shelfOn) {
        Atlas.size(w);
        if (!ids.some((i) => $(i) && !$(i).hidden)) throw Error('none');
      }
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
  const names = () =>
    [...$('p-year').querySelectorAll('section[id]:not(.only):not(#poster)')]
      .filter((e) => !e.hidden && e.querySelector('h1,h2'))
      .map((e) => [
        e.id,
        [...e.querySelectorAll('h1,h2')]
          .map((h) => h.textContent.split('\n')[0])
          .filter(Boolean)
          .slice(0, 2)
          .join(en() ? ', ' : '、'),
      ]);
  const openShot = (id) => {
    const sh = !$('p-shelf').hidden,
      one = id || sh,
      N = names();
    const nine =
      !one &&
      S.xl === 's' &&
      NINE.filter((i) => N.some((n) => n[0] === i) && (i !== 'pick' || S.xq || picks.some((p) => p.k === 't'))).slice(0, 9);
    xids = id ? [id] : sh ? null : nine || N.map((n) => n[0]);
    const pv = (sh ? SHELF : cur === 'all' ? ys.flatMap((y) => WR[y].fin) : WR[cur]?.fin || []).filter((b) => b.sec).length;
    xd.innerHTML = `<div class="hd"><h2 id="xt">${sh ? X('保存') + (en() ? ': ' : '：') + X('书架') : X('保存长图')}</h2><button data-x>${X('关闭')}</button></div><div class="xg"><div class="ops">${sh ? '' : `<label class="li">${X('放哪些')}<select id="xw"><option value="">${X('全部板块')}</option>${N.map((n) => `<option value="${n[0]}"${n[0] === id ? ' selected' : ''}>${E(n[1])}</option>`).join('')}</select></label>`}${sl(
      'xl',
      '排版',
      [['m', '手机'], ['w', '电脑'], ...(sh ? [] : [['s', one ? '方图' : '九张方图']])],
    )}${sh ? '' : sw('xq', '放划线')}${pv ? sw('xv', '放私密书', S.priv ? X('放私密书说明', { 本数: pv }) : '') : ''}${one ? '' : `<details><summary>${X('自己挑')}</summary>${N.map((n) => `<label class="ck"><input type="checkbox" data-id="${n[0]}"${xids.includes(n[0]) ? ' checked' : ''}>${E(n[1])}</label>`).join('')}</details>`}<div id="xs"${web && !dl ? ' hidden' : ''}></div><p id="xe" class="er" role="alert"></p>${!sh && window.onExport ? `<div class="xh"><button type="button" id="xh">${X('导出网页')}</button><p class="sub" id="xhs" role="status">${X('导出说明')}</p><button type="button" id="xf">${X('给朋友')}</button><p class="sub">${X('给朋友说明')}</p></div>` : ''}</div><div class="ph" id="xp" tabindex="0" aria-label="${X('预览')}" aria-live="polite"></div></div>`;
    sync();
    if (!xd.open) xd.showModal();
    xd.scrollTop = 0;
    make();
  };
  let chain = Promise.resolve();
  const make = () => {
    const id = ++job;
    shot = null;
    $('xs').innerHTML = `<button class="play" disabled>${X('存成图片')}</button>`;
    $('xe').textContent = '';
    $('xp').innerHTML = `<p class="sub">${X('正在生成')}</p>`;
    chain = chain.then(async () => {
      if (id !== job || !xd.open) return;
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
        shot = B.map((b, i) => [
          b,
          `reading-${xids ? cur : 'shelf'}${B.length > 1 ? '-' + (i + 1) : ''}${xids?.length === 1 || S.xl === 's' ? '-' + xids[i] : ''}.jpg`,
        ]);
        $('xp').replaceChildren(...L);
        $('xp').classList.toggle('grid', S.xl === 's' && L.length > 1);
        const pic = S.xl === 's' && B.length > 1;
        $('xs').innerHTML = (pic ? [0] : shot)
          .map(
            (_, i) =>
              `<button class="play" data-sv="${pic ? 'all' : i}">${pic ? X('存几张', { 张数: B.length }) : B.length > 1 ? X('存第几张', { 第几: i + 1, 张数: B.length }) : X('存成图片')}</button>`,
          )
          .join('');
      } catch (e) {
        if (id === job) {
          $('xp').innerHTML = '';
          $('xe').textContent = txt(e?.message === 'none' ? '这节没有内容' : '没生成');
        }
      }
    });
  };
  xd.addEventListener('change', (e) => {
    const t = e.target;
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
    if (e.target.id === 'xh') onExport(e.target, $('xhs'));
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
  $('bl').onclick = () => openShot('');
  if (GUEST) {
    root.classList.add('guest');
    $('bs').remove();
    $('bl').remove();
  }
  // What export.js asks about when it makes a page for friends
  window.Mine = {
    S,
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
    const s = location.hash === '#shelf';
    $('p-shelf').hidden = !s;
    $('p-year').hidden = s;
    document
      .querySelectorAll('nav a')
      .forEach((a) => (a.hash === (s ? '#shelf' : '#year') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    scrollTo(0, 0);
    if (s) Atlas.stop();
    else Atlas.redraw();
  };
  if (cur !== 'all' && !WR[cur] && cur !== ys[0] + 1) cur = ys[0];
  look();
  words();
  Atlas.set(S.hop, S.hold);
  show(cur);
  tools();
  shelf();
  addEventListener('hashchange', go);
  document.addEventListener('data', () => {
    root.classList.add('still');
    take();
    calc();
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
    t && !dlg.open ? st(t, e.clientX, e.clientY) : (T.hidden = true);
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
