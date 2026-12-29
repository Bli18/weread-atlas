// Saves the page as one HTML file: page, words, maps, data and covers. Loaded by setup.js when the reader asks for it.
// Hidden books are in there too. From the hosted version the file also carries WeRead's replies, which weread.py --import can read;
// what names the reader's account is taken out of them first. The key is never part of the file.
window.Export = {
  slim: (raw) =>
    JSON.stringify(raw, (k, v) =>
      /vids?$|^(avatar|nick|user|signature|reviewId)$/i.test(k) || (k === 'author' && typeof v === 'object') ? undefined : v,
    ),
  // tell(done, all) is called as covers come in. Returns the file and how many books have no cover
  page: async (tell) => {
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
    const { WR, SHELF, YEARS, META } = structuredClone({ WR: window.WR, SHELF: window.SHELF, YEARS: window.YEARS, META: window.META }),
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
    for (const k of Object.keys(localStorage)) if (/^wr-(set|year|shelf2|pick-.+)$/.test(k)) SAVED[k] = store.get(k);
    if (window.SET) SAVED['wr-set'] = window.SET;

    let raw = '';
    if (window.API) {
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
        `Object.assign(window, ${json({ SAVED, WR, SHELF, YEARS, META })});\nwindow.SHEETS = ${json(sheets)}.map((s) => URL.createObjectURL(new Blob([Uint8Array.from(atob(s), (c) => c.charCodeAt(0))], { type: 'image/jpeg' })));`,
      ),
      await list('text', 'words', 'stamps', 'who', 'map', 'app'),
      raw,
      '</body></html>\n',
    ];
    if (!parts[0].includes('<style>')) throw Error('head');
    return [new Blob(parts, { type: 'text/html' }), ids.length - at.size];
  },
};
