// World map, map of China's provinces, and the timeline. Finishing a book lights up the author's country and home province, coloured by continent.
const Atlas = (() => {
  const $ = (i) => document.getElementById(i),
    S = d3.select,
    calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const ZH = Object.fromEntries(Object.entries(PLACES).map(([k, v]) => [k, v.slice(3)]));
  const PT = {
    中国: [104, 35.5],
    美国: [-98, 39],
    法国: [2.4, 46.8],
    挪威: [9, 61],
    俄罗斯: [45, 57],
    加拿大: [-105, 56],
    智利: [-71, -33],
    马来西亚: [102, 4],
  };
  const W = topojson
    .feature(WORLD, WORLD.objects.countries)
    .features.filter((f) => !['Antarctica', 'Taiwan', 'Hong Kong', 'Macao'].includes(f.properties.name));
  W.forEach((f) => {
    const n = ZH[f.properties.name];
    f.n = n;
    f.c = Stamps.ink(n);
    if (n && !PT[n]) PT[n] = d3.geoCentroid(f);
  });
  const P = PROV.features;
  P.forEach((f) => (f.n = f.properties.n));
  const PP = Object.fromEntries(P.map((f) => [f.n, f.properties.c]));
  const lv = (n) => (n >= 5 ? ' c' : n >= 2 ? ' b' : n ? ' a' : '');
  let many = false,
    bk = [],
    past = new Set(),
    pos = 0,
    sel = '',
    pickCb = () => {},
    wv,
    cv,
    run = 0,
    cv1 = () => '',
    paintCb = () => {};
  let mode = 'none',
    hold = 1500; // how a country lights up, and how long each book stays; both come from Settings
  const at = (b) => (b.g === '中国' && PP[b.p] ? PP[b.p] : PT[b.g]);
  const cnt = (k) => {
    const m = {};
    bk.slice(0, pos).forEach((b) => {
      if (b[k]) m[b[k]] = (m[b[k]] || 0) + 1;
    });
    return m;
  };
  const conic = () => d3.geoConicEqualArea().parallels([25, 47]).rotate([-105, 0]);
  const view = (id, feats, proj, box, world) => {
    const s = S('#' + id),
      w = s.node().clientWidth || 600,
      h = s.node().clientHeight || 300;
    s.selectAll('*').remove();
    s.attr('viewBox', `0 0 ${w} ${h}`);
    proj.fitExtent(
      [
        [8, 8],
        [w - 8, h - (world && w > 600 ? 14 : 8)],
      ],
      { type: 'FeatureCollection', features: box || feats },
    );
    const pa = d3.geoPath(proj),
      g = s.append('g');
    if (world)
      g.append('path')
        .attr('class', 'grat')
        .attr('d', pa(d3.geoGraticule().step([20, 20])()));
    const c = world
        ? g
            .append('g')
            .selectAll('path')
            .data(feats)
            .join('path')
            .attr('class', 'ct')
            .attr('d', pa)
            .style('--c', (f) => f.c)
        : null,
      p = g.append('g').selectAll('path').data(P).join('path').attr('class', 'ct').attr('d', pa).style('--c', 'var(--as)');
    const v = { s, w, h, proj, g, c, p, mv: g.append('g'), lb: g.append('g'), k: 1, world };
    v.z = d3
      .zoom()
      .scaleExtent([1, world ? 14 : 6])
      .translateExtent([
        [0, 0],
        [w, h],
      ])
      .filter((e) => (e.type === 'wheel' ? e.ctrlKey || e.metaKey || v.k > 1 : e.touches ? e.touches.length > 1 || v.k > 1 : !e.button))
      .on('zoom', (e) => {
        v.k = e.transform.k;
        s.style('touch-action', v.k > 1 ? 'none' : 'pan-y');
        g.attr('transform', e.transform);
        labels(v);
      });
    s.call(v.z).on('dblclick.zoom', null);
    const hit = (e, f, k) => {
      const n = k === 'p' && !cnt('p')[f.n] ? '中国' : f.n;
      if (!cnt('p')[n] && !cnt('g')[n]) return;
      stop();
      choose(n);
    };
    c?.on('click', (e, f) => hit(e, f, 'g'));
    p.on('click', (e, f) => hit(e, f, 'p'));
    return v;
  };
  // m: how many books for every place; 0 gives the name alone
  const say = (d) => txt(d[0]) + (d[1] ? ' ' + d[1] : '');
  const labels = (v, m = v.world ? cnt('g') : cnt('p')) => {
    const pt = v.world ? PT : PP,
      done = [];
    let a = Object.entries(m).filter((d) => pt[d[0]]);
    if (v.world && v.k >= 4) {
      const q = cnt('p');
      a = a.filter((d) => d[0] !== '中国').concat(Object.entries(q).filter((d) => PP[d[0]]));
    }
    a.sort((x, y) => y[1] - x[1]);
    const at = (n) => v.proj(pt[n] || PP[n]),
      r = 5 / v.k;
    a.forEach((d) => {
      const [x, y] = at(d[0]);
      done.push([x - r, y - r, x + r, y + r]);
    });
    a.forEach((d) => {
      const [x, y] = at(d[0]),
        t = say(d),
        w = (t.length * (en() ? 7 : 12) + 8) / v.k,
        h = 17 / v.k;
      d.show = true;
      for (const s of [
        [1, 0],
        [-1, 0],
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ]) {
        const x0 = x + (s[0] > 0 ? 6 / v.k : -w - 6 / v.k),
          y0 = y + (s[1] * 13) / v.k - h / 2,
          b = [x0, y0, x0 + w, y0 + h];
        if (b[2] > v.w - 4 || b[0] < 4) continue;
        if (!done.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) {
          done.push(b);
          d.s = s;
          return;
        }
      }
      d.show = false;
    });
    const g = v.lb
      .selectAll('g')
      .data(a, (d) => d[0])
      .join((e) => {
        const n = e.append('g');
        n.append('circle').attr('r', 3.5).attr('fill', 'var(--paper)').attr('stroke', 'var(--ink)').attr('stroke-width', 1.5);
        n.append('text').attr('class', 'lb').attr('y', 4.5);
        return n;
      });
    g.attr('transform', (d) => `translate(${at(d[0])}) scale(${1 / v.k})`)
      .select('text')
      .text((d) => (d.show ? say(d) : ''))
      .attr('x', (d) => (d.s?.[0] < 0 ? -8 : 8))
      .attr('y', (d) => 4.5 + (d.s?.[1] || 0) * 13)
      .attr('text-anchor', (d) => (d.s?.[0] < 0 ? 'end' : 'start'));
  };
  const paint = () => {
    const g = cnt('g'),
      p = cnt('p');
    wv.c.attr(
      'class',
      (f) =>
        'ct' +
        (f.n === '中国' && g.中国 ? ' cn' : lv(g[f.n])) +
        (!g[f.n] && past.has(f.n) ? ' pa' : '') +
        (sel && sel === f.n ? ' on' : ''),
    );
    [wv, cv].forEach((v) =>
      v.p.attr('class', (f) => 'ct' + (lv(p[f.n]) || (g.中国 ? ' cn' : past.has('中国') ? ' pa' : '')) + (sel && sel === f.n ? ' on' : '')),
    );
    labels(wv);
    labels(cv);
    paintCb(g, p);
    document.querySelectorAll('#dots i').forEach((d) => {
      d.classList.toggle('y', +d.dataset.x < pos);
      d.classList.toggle('lit', playing && +d.dataset.x === pos - 1);
    });
    const n = pos,
      b = bk[n - 1];
    $('state').textContent = n
      ? txt('重放进度', { 日期: b.d ? (many ? full(b.d) : md(b.d)) + (en() ? ': ' : '，') : '', 本数: n, 国家数: Object.keys(g).length }) +
        (Object.keys(p).length ? txt('重放进度省份', { 省份数: Object.keys(p).length }) : '')
      : '';
    const u = bk.slice(0, pos).filter((b) => b.g === '中国' && !b.p).length;
    $('cnote').textContent = g.中国 ? txt('中国图', { 本数: g.中国 }) + (u ? txt('中国图没标省份', { 本数: u }) : '') : txt('没有中国作者');
  };
  const ring = (v, q, c) => {
    if (calm || !q) return;
    const [x, y] = v.proj(q);
    v.mv
      .append('g')
      .attr('transform', `translate(${x},${y}) scale(${1 / v.k})`)
      .append('circle')
      .attr('class', 'ring')
      .style('--c', c)
      .on('animationend', function () {
        this.parentNode.remove();
      });
  };
  const hop = (v, a, b, ms, id, col) =>
    new Promise((done) => {
      if (!a || !b || calm || mode === 'none' || (a[0] === b[0] && a[1] === b[1])) return done();
      const [x0, y0] = v.proj(a),
        [x1, y1] = v.proj(b),
        L = Math.hypot(x1 - x0, y1 - y0),
        cx = (x0 + x1) / 2,
        cy = (y0 + y1) / 2 - Math.min(L * 0.32, v.h * 0.32),
        d = `M${x0},${y0}Q${cx},${cy} ${x1},${y1}`;
      const arc = v.mv.append('path').attr('class', 'arc').attr('d', d).attr('vector-effect', 'non-scaling-stroke'),
        n = arc.node(),
        T = n.getTotalLength(),
        m = v.mv.append('g').attr('class', 'hop').style('--c', col);
      mode === 'plane' ? m.append('path').attr('d', 'M13,0L-10,-9L-5,0L-10,9ZM13,0L-5,0') : m.append('circle').attr('r', 6.5);
      const t0 = performance.now(),
        end = () => {
          m.remove();
          arc.style('opacity', 0);
          setTimeout(() => arc.remove(), 800);
          done();
        };
      const f = (t) => {
        const u = Math.min(1, (t - t0) / ms),
          e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
        if (id !== run) return end();
        const p = n.getPointAtLength(T * e),
          q = n.getPointAtLength(Math.min(T, T * e + 1)),
          r = n.getPointAtLength(Math.max(0, T * e - 1));
        m.attr(
          'transform',
          `translate(${p.x},${p.y}) rotate(${mode === 'plane' ? (Math.atan2(q.y - r.y, q.x - r.x) * 180) / Math.PI : 0}) scale(${1 / v.k})`,
        );
        u < 1 ? requestAnimationFrame(f) : end();
      };
      requestAnimationFrame(f);
    });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let playing = false;
  // Replay: light one book up, hold, then slide to the next. The slide depends on the days between them, up to 0.9 s, and at least 0.6 s when something flies across
  const gone = (i) => {
    const a = bk[i - 1],
      b = bk[i],
      d = Math.max(0, dn(b) - (a ? dn(a) : 0)),
      t = d ? Math.min(900, 150 + d * (many ? 6 : 25)) : 0;
    return mode !== 'none' && a && a.g + a.p !== b.g + b.p ? Math.max(620, t) : t;
  };
  const btn = () => {
    $('play').textContent = txt(playing ? '停下' : pos && pos < bk.length ? '接着放' : many ? '重放多年' : '重放一年');
  };
  const stop = () => {
    run++;
    playing = false;
    if (!wv) return; // a page without the year
    btn();
    paint();
  };
  const slide = (a, b, ms, id) =>
    new Promise((done) => {
      const t0 = performance.now(),
        f = (t) => {
          const u = ms > 0 ? Math.max(0, Math.min(1, (t - t0) / ms)) : 1;
          if (id !== run) return done();
          $('rng').value = a + (b - a) * u;
          u < 1 ? requestAnimationFrame(f) : done();
        };
      requestAnimationFrame(f);
    });
  const play = async () => {
    if (playing) return stop();
    const id = ++run;
    playing = true;
    if (pos >= bk.length) {
      pos = 0;
      sel = '';
      $('rng').value = 0;
      paint();
    }
    btn();
    home();
    let lastP = null,
      from = +$('rng').value;
    for (let i = pos - 1; i >= 0 && !lastP; i--) lastP = PP[bk[i].p] || null;
    while (pos < bk.length && id === run) {
      const b = bk[pos],
        a = bk[pos - 1],
        ms = gone(pos),
        col = Stamps.ink(b.g);
      await Promise.all([
        slide(from, dn(b), ms, id),
        hop(wv, a && at(a), at(b), ms, id, col),
        PP[b.p] ? hop(cv, lastP, PP[b.p], ms, id, col) : 0,
      ]);
      if (id !== run) return;
      pos++;
      sel = '';
      from = dn(b);
      paint();
      ring(wv, at(b), col);
      if (PP[b.p]) {
        ring(cv, PP[b.p], col);
        lastP = PP[b.p];
      }
      pickCb({ b });
      await wait(hold);
    }
    if (id === run) {
      await slide(from, hi, 600, id);
      if (id === run) stop();
    }
  };
  const home = () => [wv, cv].forEach((v) => (calm ? v.s : v.s.transition().duration(450)).call(v.z.transform, d3.zoomIdentity));
  const fly = (n) => {
    const go = (v, f, mx) => {
      const b = d3.geoPath(v.proj).bounds(f),
        k = Math.max(1, Math.min(mx, 0.6 / Math.max((b[1][0] - b[0][0]) / v.w, (b[1][1] - b[0][1]) / v.h))),
        q = v.proj(v.world ? PT[n] || PP[n] : PP[n]);
      (calm ? v.s : v.s.transition().duration(700)).call(
        v.z.transform,
        d3.zoomIdentity
          .translate(v.w / 2, v.h / 2)
          .scale(k)
          .translate(-q[0], -q[1]),
      );
    };
    const p = P.find((f) => f.n === n);
    if (p) {
      go(cv, p, 3);
      return;
    }
    const c = W.find((f) => f.n === n);
    if (c) go(wv, c, ['美国', '俄罗斯', '加拿大'].includes(n) ? 3 : 7);
  };
  const choose = (n, quiet) => {
    sel = n;
    paint();
    if (!quiet) fly(n);
    const k = PP[n] ? 'p' : 'g';
    pickCb({ n, l: bk.slice(0, pos).filter((b) => b[k] === n) });
  };
  let lo = 0,
    hi = 365;
  const dn = (b) => (b.d || many ? Math.round((new Date((b.d || b.y + '-12-31') + 'T00:00') - lo) / 864e5) : hi); // books without a date go to the end of their year
  // One cell per book on the timeline: a small cover for one year, a continent-coloured square for all years. Crowded dates move to the next free cell; hover for the exact date
  const strip = () => {
    const box = $('dots'),
      W = box.clientWidth,
      small = W < 600,
      w = many ? (small ? 8 : 11) : small ? 17 : 25,
      h = many ? w - 2 : ((w - 2) * 190) / 132,
      n = Math.max(1, Math.floor(W / w)),
      cap = Math.max(many ? 8 : 3, Math.ceil((bk.length * 1.5) / n)),
      used = Array(n).fill(0),
      rows = Array(n).fill(0);
    const slots = bk
      .map((b) => {
        const q = Math.min(n - 1, Math.floor((dn(b) / (hi + 1)) * n));
        for (let d = 0; d < n; d++)
          for (const s of [q - d, q + d])
            if (used[s] < cap) {
              used[s]++;
              return s;
            }
      })
      .sort((a, b) => a - b);
    box.style.setProperty('--h', Math.max(...used, 1) * (h + 2) + 'px');
    box.innerHTML = bk
      .map(
        (b, x) =>
          `<i data-x="${x}" style="left:${(slots[x] * W) / n}px;width:${W / n - 2}px;bottom:${rows[slots[x]]++ * (h + 2)}px;${many ? `height:${h}px;border-radius:2px;background:${Stamps.ink(b.g)}` : ''}" data-tip="${b.et}" data-lab="${b.d ? full(b.d) : txt('没有日期')}">${many ? '' : cv1(b)}</i>`,
      )
      .join('');
  };
  const draw = () => {
    const box = P;
    wv = view('world', W, d3.geoNaturalEarth1().rotate([-150, 0]), null, true);
    cv = view('china', P, conic(), box, false);
    strip();
    paint();
  };
  const load = (books, o) => {
    run++;
    playing = false;
    bk = books;
    many = !!o.many;
    cv1 = o.cv;
    past = new Set(o.past);
    pos = bk.length;
    sel = '';
    lo = new Date(o.from + 'T00:00');
    hi = Math.round((new Date(o.to + 'T00:00') - lo) / 864e5);
    const r = $('rng');
    r.min = 0;
    r.max = hi;
    r.step = 'any';
    r.value = hi;
    r.disabled = $('play').disabled = !bk.length;
    $('ticks').innerHTML = many
      ? o.many.map((y) => `<span>${innerWidth < 600 ? "'" + String(y).slice(2) : y}</span>`).join('')
      : Array.from(
          { length: 12 },
          (_, m) => `<span>${en() ? (innerWidth < 600 ? MONTHS[m][0] : MONTHS[m]) : innerWidth < 600 ? m + 1 : month(m + 1)}</span>`,
        ).join('');
    const on = new Set(bk.map((b) => Stamps.continent(b.g)).concat(o.past.map(Stamps.continent)));
    $('mkey').innerHTML =
      Object.entries(Stamps.INK)
        .filter((e) => on.has(e[0]))
        .map((e) => `<span><i style="--c:var(--${e[1]})"></i>${txt(e[0])}</span>`)
        .join('') +
      (bk.length ? `<span>${txt('图例深浅')}</span>` : '') +
      (past.size ? `<span>${txt('图例往年')}</span>` : '') +
      (bk.length ? `<span class="hint">${txt('图例点击')}</span>` : '');
    draw();
    btn();
    home();
    pickCb(pos ? { b: bk[pos - 1] } : {});
  };
  $('play').onclick = play;
  $('rng').oninput = (e) => {
    stop();
    const v = +e.target.value;
    pos = v >= hi - 0.5 ? bk.length : bk.filter((b) => dn(b) <= v).length;
    sel = '';
    paint();
    btn();
    pickCb(pos ? { b: bk[pos - 1] } : {});
  };
  $('dots').onclick = (e) => {
    const i = e.target.closest('i');
    if (!i) return;
    stop();
    pos = +i.dataset.x + 1;
    const b = bk[pos - 1];
    $('rng').value = dn(b);
    sel = '';
    paint();
    btn();
    ring(wv, at(b), Stamps.ink(b.g));
    if (PP[b.p]) ring(cv, PP[b.p], 'var(--as)');
    pickCb({ b });
  };
  $('zi').onclick = () => wv.s.transition().duration(250).call(wv.z.scaleBy, 1.7);
  $('zo').onclick = () =>
    wv.s
      .transition()
      .duration(250)
      .call(wv.z.scaleBy, 1 / 1.7);
  $('zr').onclick = () => {
    if (sel) pickCb(pos ? { b: bk[pos - 1] } : {});
    sel = '';
    paint();
    home();
  };
  // Before a picture is taken, draw the map and timeline at the picture's width (540 phone, 720 square, 1280 desktop); no width = back to normal
  const size = (w) => {
    const m = w < 600,
      A = !w
        ? [['', ''], ['', ''], '']
        : m
          ? [[497, 210], [497, 262], 479]
          : w < 800
            ? [[656, 292], [321, 250], 656]
            : [[811, 447], [352, 256], 1159],
      u = (v) => v && v + 'px';
    ['world', 'china'].forEach((i, k) => {
      $(i).style.width = $(i).style.minWidth = u(A[k][0]); // min: a narrow phone would squeeze it
      $(i).style.height = u(A[k][1]);
    });
    $('dots').style.width = u(A[2]);
    draw();
  };
  // A map to look at, for the page of all years. Returns what lights it up: the countries given, `fresh` ones with a ring
  // cn: the height of a map of China's provinces instead of the world
  const still = (el, w, cn) => {
    const h = Math.round(cn || w * 0.52),
      pt = cn ? PP : PT,
      proj = (cn ? conic() : d3.geoNaturalEarth1().rotate([-150, 0])).fitExtent([[4, 4], [w - 4, h - 4]], { type: 'FeatureCollection', features: cn ? P : W }), // prettier-ignore
      s = S(el).attr('viewBox', `0 0 ${w} ${h}`);
    s.selectAll('*').remove();
    const c = s.append('g').selectAll('path').data(cn ? P : [...W, ...P]).join('path').attr('d', d3.geoPath(proj)).style('--c', (f) => f.c || 'var(--as)'), // prettier-ignore
      v = { w, k: 1, world: !cn, proj, mv: s.append('g'), lb: s.append('g') };
    return (names, fresh) => {
      const at = (f) => [!cn && PP[f.n] ? '中国' : f.n].find((n) => names.includes(n));
      c.attr('class', (f) => 'ct' + (at(f) ? ' b' : '')).attr('data-pl', (f) => at(f) ?? null);
      labels(v, Object.fromEntries(names.map((n) => [n, 0])));
      v.lb.selectAll('g').attr('data-pl', (d) => d[0]);
      fresh.forEach((n) => ring(v, pt[n], Stamps.ink(cn ? '中国' : n)));
    };
  };
  let ww = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth !== ww && wv && $('world').clientWidth) {
      ww = innerWidth;
      draw();
    }
  });
  return {
    load,
    stop,
    busy: () => playing,
    size,
    still,
    set: (m, h) => {
      mode = m;
      hold = h;
      btn();
    },
    redraw: () => wv && $('world').clientWidth && draw(),
    onPick: (f) => (pickCb = f),
    onPaint: (f) => (paintCb = f),
    count: () => [cnt('g'), cnt('p')],
    places: () => ({ g: Object.keys(cnt('g')).length, p: Object.keys(cnt('p')).length }),
    get pos() {
      return pos;
    },
  };
})();
