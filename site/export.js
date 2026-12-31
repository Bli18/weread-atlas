// Saves the page as one HTML file: page, words, maps, data and covers. Loaded by setup.js when the reader asks for it.
// Hidden books are in there too. From the hosted version the file also carries WeRead's replies, which weread.py --import can read;
// what names the reader's account is taken out of them first. The key is never part of the file.
// A page for friends is different: what was not ticked is not in the file at all (pare).
window.Export = {
  slim: (raw) =>
    JSON.stringify(raw, (k, v) =>
      /vids?$|^(avatar|nick|user|signature|reviewId)$/i.test(k) || (k === 'author' && typeof v === 'object') ? undefined : v,
    ),
  // The data for a page made for friends. ids: the private books, web novels and audiobooks that may go along; notes: the
  // highlights and thoughts, as 'id h 3'. Everything else is left out, and nothing says that a book was read privately
  pare: (ids, notes) => {
    const { S, placed, shown } = Mine,
      ok = (b) => shown(b) && (!(b.sec || b.web || b.au) || ids.has(b.i)),
      cut = ({ sec, web, ...b }) => {
        const k = '@' + Who.key(b.a),
          has = (t) => (_, x) => notes.has(`${b.i} ${t} ${x}`),
          te = S.nm[b.i] || b.te || (S.tr && S.nw[b.i]),
          ae = S.nm[k] || b.ae || (S.tr && S.nw[k]);
        return {
          ...placed(b),
          ...(te && { te }),
          ...(ae && { ae }),
          ...(b.hl && { hl: b.hl.filter(has('h')), hd: b.hd.filter(has('h')), th: b.th.filter(has('t')) }),
        };
      },
      some = (l) => l.filter(ok).map(cut),
      SHELF = some(window.SHELF);
    return {
      // WeRead's hours per category count the books left out too, so they stay out as well
      WR: Object.fromEntries(Object.entries(window.WR).map(([y, W]) => [y, { ...W, fin: some(W.fin), road: some(W.road), cats: [] }])),
      SHELF,
      YEARS: window.YEARS,
      META: { asOf: META.asOf, hide: [] },
      SET: {
        ...Object.fromEntries(['fin', 'road', 'col', 'look', 'lang', 'hop', 'hold'].map((k) => [k, S[k]])),
        ...{ web: 1, priv: 1, audio: +SHELF.some((b) => b.au), auto: 0, tr: 0 },
      },
    };
  },
  // The window where the reader ticks what friends may see. send(button, line, data) makes the file and hands it over
  friend: (send) => {
    const E = (t) => String(t).replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';'),
      X = (k, o) => E(txt(k, o)),
      B = Mine.books(),
      key = (n) => `${n.i} ${n.k} ${n.t.c ?? n.t}`,
      A = [...Map.groupBy(Mine.notes(), key).values()].map((l) => ({ ...l[0], hand: l.some((n) => n.hand) })),
      was = store.get('wr-friend', { b: [], n: {} }), // ticks from last time; a note by its words, as its number may change
      d = document.createElement('dialog'),
      q = (s) => d.querySelector(s),
      on = (s) => [...d.querySelectorAll(s + ' input:checked')].map((i) => i.value),
      box = (v, yes, html) =>
        `<label class="li"><span class="bn">${html}</span><input type="checkbox" value="${E(v)}"${yes ? ' checked' : ''}></label>`;
    d.id = 'fd';
    d.setAttribute('aria-labelledby', 'fdt');
    d.innerHTML = `<div class="set"><div class="hd"><h2 id="fdt">${X('给朋友')}</h2><button data-x>${X('关闭')}</button></div><p>${X('给朋友总数')}</p>
${B.length ? `<fieldset id="fb"><legend>${X('默认不放')} <small></small></legend><input type="search" id="fq" aria-label="${X('搜索框')}" placeholder="${X('搜索框')}"><div class="hl">${B.map((b) => box(b.i, was.b.includes(b.i), `${Mine.cv(b)}<span>${E(b.t)}<small>${E(comma(b.state, b.a))}</small></span>`)).join('')}</div></fieldset>` : ''}
${A.length ? `<fieldset id="fn"><legend>${X('划线标题')} <small></small></legend><p class="sub">${X('给朋友划线')}</p><div class="hl">${A.map((n, j) => box(j, was.n[key(n)] ?? n.hand, `${Mine.cv(n.b)}<span>${n.t.q ? `<small>${E(n.t.q)}</small>` : ''}${E(n.t.c ?? n.t)}<small>${E(comma(quoted(n.b.t), txt(n.k === 'h' ? '划线' : '想法')))}</small></span>`)).join('')}</div></fieldset>` : ''}
<button class="play" id="fo">${X('给朋友导出')}</button><p class="sub" id="fs1" role="status"></p></div>`;
    // a note goes along only if its book does
    const count = () => {
      const ids = new Set(on('#fb'));
      d.querySelectorAll('#fn .li').forEach((l, j) => (l.hidden = B.some((b) => b.i === A[j].i) && !ids.has(A[j].i)));
      for (const f of d.querySelectorAll('fieldset')) {
        const all = [...f.querySelectorAll('.li')].filter((l) => f.id === 'fb' || !l.hidden);
        f.querySelector('legend small').textContent = txt('已勾几个', {
          勾: all.filter((l) => l.querySelector(':checked')).length,
          共: all.length,
        });
      }
      return ids;
    };
    d.addEventListener('change', count);
    d.addEventListener('input', (e) => {
      if (e.target.id !== 'fq') return;
      const s = e.target.value.trim().toLowerCase();
      d.querySelectorAll('#fb .li').forEach((l) => (l.hidden = !l.textContent.toLowerCase().includes(s)));
    });
    d.addEventListener('click', (e) => e.target === d && d.close());
    d.addEventListener('close', () => d.remove());
    q('#fo').onclick = () => {
      const ids = count(),
        yes = [...d.querySelectorAll('#fn .li')].map((l) => !l.hidden && l.querySelector('input').checked);
      store.set('wr-friend', {
        b: [...ids],
        n: Object.fromEntries(A.map((n, j) => [key(n), +d.querySelectorAll('#fn input')[j].checked])),
      });
      send(q('#fo'), q('#fs1'), Export.pare(ids, new Set(A.filter((_, j) => yes[j]).map((n) => `${n.i} ${n.k} ${n.x}`))));
    };
    document.body.append(d);
    count();
    d.showModal();
  },
  // tell(done, all) is called as covers come in. Returns the file and how many books have no cover
  page: async (tell, guest) => {
    const text = async (f) => {
      const r = await fetch(f);
      if (!r.ok) throw Error(f);
      return r.text();
    };
    const b64 = (blob) =>
      new Promise((ok, no) => {
        const r = new FileReader();
        r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1));
        r.onerror = () => no(r.error);
        r.readAsDataURL(blob);
      });
    const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
    const js = (t) => `<script>${t.replace(/<\/(script)/gi, '<\\/$1')}</script>\n`;

    // Covers in sheets of 9 by 6, as sheets() in weread.py makes them; b.k is a book's place, -1 without a cover
    const { WR, SHELF, YEARS, META } = structuredClone(
        guest || { WR: window.WR, SHELF: window.SHELF, YEARS: window.YEARS, META: window.META },
      ),
      every = Object.values(WR)
        .flatMap((y) => [...y.fin, ...y.road])
        .concat(SHELF),
      ids = [...new Set(every.map((b) => b.i))],
      at = new Map(),
      sheets = [],
      [w, h] = [250, 360];
    const load = (src) =>
      new Promise((ok) => {
        const m = new Image(),
          late = setTimeout(() => ((m.src = ''), ok(null)), 3e4),
          end = (x) => (clearTimeout(late), ok(x));
        m.onload = () => end(m);
        m.onerror = () => end(null);
        m.src = src;
      });
    // Online a cover may take many seconds, so 40 at a time, each with a time limit and a second try
    const pics = ids.map(() => {
      let ok;
      return Object.assign(new Promise((r) => (ok = r)), { ok });
    });
    let next = 0,
      done = 0;
    const work = async () => {
      for (let j; (j = next++) < ids.length; tell(++done, ids.length)) {
        const src = window.COVER ? COVER(ids[j], true) : 'cover/' + ids[j];
        pics[j].ok(src ? (await load(src)) || (await load(src)) : null);
      }
    };
    for (let n = 0; n < 40; n++) work();
    for (let z = 0; z < ids.length; z += 54) {
      const c = Object.assign(document.createElement('canvas'), { width: 9 * w, height: 6 * h }),
        x = c.getContext('2d', { alpha: false });
      x.imageSmoothingQuality = 'high';
      x.fillStyle = '#c8c8c8';
      x.fillRect(0, 0, c.width, c.height);
      (await Promise.all(pics.slice(z, z + 54))).forEach((m, j) => {
        if (!m) return;
        at.set(ids[z + j], z + j);
        const X = (j % 9) * w,
          Y = Math.floor(j / 9) * h,
          wide = m.naturalWidth / m.naturalHeight > 0.85, // square covers stay whole, on their own average colour
          k = Math[wide ? 'min' : 'max'](w / m.naturalWidth, h / m.naturalHeight);
        x.save();
        x.beginPath();
        x.rect(X, Y, w, h);
        x.clip();
        if (wide) {
          const dot = Object.assign(document.createElement('canvas'), { width: 1, height: 1 });
          dot.getContext('2d').drawImage(m, 0, 0, 1, 1);
          x.drawImage(dot, X, Y, w, h);
        }
        x.drawImage(m, X + (w - m.naturalWidth * k) / 2, Y + (h - m.naturalHeight * k) / 2, m.naturalWidth * k, m.naturalHeight * k);
        x.restore();
      });
      const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.82));
      if (!b) throw Error('canvas');
      sheets.push(await b64(b));
      c.width = c.height = 0; // iPhones run out of canvas memory otherwise
    }
    for (const b of every) b.k = at.get(b.i) ?? -1;
    META.sprite = true;

    // The reader's choices go along, except the key and what belongs to fetching
    const SAVED = { at: Date.now() + ':' };
    if (guest) SAVED['wr-set'] = guest.SET;
    else {
      for (const k of Object.keys(localStorage)) if (/^wr-(set|year|shelf2|pick-.+)$/.test(k)) SAVED[k] = store.get(k);
      if (window.SET) SAVED['wr-set'] = window.SET;
    }

    let raw = '';
    if (window.API && !guest) {
      const z = new Blob([Export.slim(await API.raw())]).stream().pipeThrough(new CompressionStream('gzip'));
      raw = `<script type="text/plain" id="raw">${await b64(await new Response(z).blob())}</script>\n`;
    }
    const head = await text('./'),
      css = await text('style.css'),
      list = async (...f) => (await Promise.all(f.map((n) => text(n + '.js')))).map(js).join('');
    const parts = [
      head
        .slice(0, head.indexOf('<script src='))
        .replace('<link rel="stylesheet" href="style.css">', () => `<meta name="robots" content="noindex"><style>${css}</style>`)
        .replaceAll(' data-late', ` onload="this.media='all'"`),
      await list('lib/d3.min', 'lib/topojson.min', 'maps', 'places'),
      js(
        `Object.assign(window, ${json({ SAVED, WR, SHELF, YEARS, META, ...(guest && { GUEST: 1 }) })});\nwindow.SHEETS = ${json(sheets)}.map((s) => URL.createObjectURL(new Blob([Uint8Array.from(atob(s), (c) => c.charCodeAt(0))], { type: 'image/jpeg' })));`,
      ),
      await list('text', 'words', 'stamps', 'who', 'map', 'app'),
      raw,
      '</body></html>\n',
    ];
    if (!parts[0].includes('<style>')) throw Error('head');
    return [new Blob(parts, { type: 'text/html' }), ids.length - at.size];
  },
};
