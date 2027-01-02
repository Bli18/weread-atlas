// Saves the page as one HTML file: page, words, maps, data and covers. Loaded by setup.js when the reader asks for it.
// Hidden books are in there too. From the hosted version the file also carries WeRead's replies, which weread.py --import can read;
// what names the reader's account is taken out of them first. The key is never part of the file.
// A page for friends is different: what was not ticked is not in the file at all (pare). In both, neither is what only pages left out would show (only).
window.Export = {
  slim: (raw) =>
    JSON.stringify(raw, (k, v) =>
      /vids?$|^(avatar|nick|user|signature|reviewId)$/i.test(k) || (k === 'author' && typeof v === 'object') ? undefined : v,
    ),
  // What stays out of a page for friends unless picked: audiobooks, web novels, books the reader uploaded, other private ones
  kind: (b) => (b.au ? 'au' : b.web ? 'web' : b.i.startsWith('CB_') ? 'up' : b.sec ? 'sec' : ''),
  // The data for a page made for friends. ids: the books of those kinds that may go along; notes: the
  // highlights and thoughts, as 'id h 3'. Everything else is left out, and nothing says that a book was read privately
  pare: (ids, notes) => {
    const { S, placed, shown } = Mine,
      ok = (b) => shown(b) && (!Export.kind(b) || ids.has(b.i)),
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
  // What the pages picked need, and nothing else. notes: the highlights and thoughts on show in the year, as 'id h 3', which are all
  // that stays of them without the page of notes; not given for friends, where pare has left out the others already
  only: (data, pages, notes) => {
    if (pages.length === 4) return data;
    const has = (p) => pages.includes(p),
      year = has('year'),
      hours = year || has('years'),
      cut = ({ hl, hd, th, ds, dm, ...b }) => {
        const go = (t) => (_, x) => has('notes') || (year && (!notes || notes.has(`${b.i} ${t} ${x}`)));
        return { ...b, ...(year && { ds, dm }), ...(hl && { hl: hl.filter(go('h')), hd: hd.filter(go('h')), th: th.filter(go('t')) }) };
      },
      some = (l) => l.map(cut).filter((b) => hours || has('shelf') || b.hl?.length || b.th?.length),
      WR = Object.fromEntries(
        Object.entries(data.WR).map(([y, W]) => {
          const l = { fin: some(W.fin), road: some(year ? W.road : W.road.filter((b) => b.pg >= Mine.S.fin)) };
          return [
            y,
            year ? { ...W, ...l } : { year: W.year, hours: hours ? W.hours : 0, months: hours ? W.months : [], days: [], cats: [], ...l },
          ];
        }),
      ),
      SHELF = has('shelf') ? data.SHELF : [],
      left = [...SHELF, ...Object.values(WR).flatMap((W) => [...W.fin, ...W.road])],
      keys = new Set(left.flatMap((b) => [b.i, Who.key(b.a), '@' + Who.key(b.a)]));
    return {
      WR,
      SHELF,
      YEARS: hours ? data.YEARS.map((r) => (year ? r : { y: r.y, h: r.h })) : [],
      META: { ...data.META, hide: data.META.hide.filter((i) => keys.has(i)) },
      // what was set by hand or looked up, only for the books and authors left
      SET: Object.fromEntries(
        Object.entries(data.SET).map(([k, v]) => [
          k,
          v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter(([i]) => keys.has(i))) : v,
        ]),
      ),
      PAGES: pages,
    };
  },
  // The window where the reader picks what friends may see. send(button, line, data) makes the file and hands it over.
  // net, where the page can also go online: { at: {url, at} or {}, off: takes it down }; send(…, true) puts it there
  friend: (send, net) => {
    const E = (t) => String(t).replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';'),
      X = (k, o) => E(txt(k, o)),
      B = Mine.books(),
      key = (n) => `${n.i} ${n.k} ${n.t.c ?? short(n.t)}`,
      A = [...Map.groupBy(Mine.notes(), key).values()].map((l) => ({ ...l[0], hand: l.some((n) => n.hand) })),
      was = store.get('wr-friend', { b: [], n: {} }), // what was picked last time; a note by its words, as its number may change
      ids = new Set(B.filter((b) => was.b.includes(b.i)).map((b) => b.i)),
      yes = new Set(A.filter((n) => was.n[key(n)] ?? n.hand)),
      pages = () => all('.pgs :checked').map((e) => e.value),
      with1 = (n) => pages().filter((p) => n || p !== 'notes'), // no page of notes without any
      // a note can go along only if its book does, and a page that shows it
      free = () => A.filter((n) => /year|notes/.test(pages()) && (!Export.kind(n.b) || ids.has(n.i))),
      tabs = [
        ['up', '给朋友上传'],
        ['web', '给朋友网文'],
        ['sec', '给朋友私密'],
        ['au', '有声书'],
      ].filter(([k]) => B.some((b) => Export.kind(b) === k)),
      d = document.createElement('dialog'),
      q = (s) => d.querySelector(s),
      all = (s) => [...d.querySelectorAll(s)],
      cover = (b) => `<button data-in="${E(b.i)}" title="${E(comma(b.t, b.a))}">${Mine.cv(b)}<span>${E(b.t)}</span></button>`,
      part = (l, name) =>
        l.length
          ? `<div class="fg"><h3>${X(name)}<small>${l.length}</small></h3><div class="covers">${l.map(cover).join('')}</div></div>`
          : '';
    if (A.length) tabs.push(['note', '划线标题']);
    let tab = tabs[0]?.[0];
    d.id = 'fd';
    d.setAttribute('aria-labelledby', 'fdt');
    d.innerHTML = `<div class="hd"><h2 id="fdt">${X('给朋友')}</h2><button data-x>${X('关闭')}</button></div>
${Mine.pick(was.p)}
<div class="sw tabs" id="ft" role="group" aria-label="${X('给朋友')}">${tabs.map(([k, n]) => `<button data-tab="${k}">${X(n)}<small></small></button>`).join('')}</div>
<div id="fl"><div class="fh"><span id="fc" aria-live="polite"></span><div class="tools"><label><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input type="search" id="fq" aria-label="${X('搜索框')}" placeholder="${X('搜索框')}"></label><button id="fa"></button></div></div>
${tabs
  .map(([k]) => {
    const l = B.filter((b) => Export.kind(b) === k);
    return `<div data-p="${k}">${
      k === 'note'
        ? `<p class="sub">${X('给朋友划线')}</p>${A.map((n, j) => `<label class="li"><span class="bn">${Mine.cv(n.b)}<span>${n.t.q ? `<small>${E(short(n.t.q))}</small>` : ''}${E(n.t.c ?? short(n.t))}<small>${E(comma(quoted(n.b.t), txt(n.k === 'h' ? '划线' : '想法')))}</small></span></span><input type="checkbox" value="${j}"></label>`).join('')}`
        : part(
            l.filter((b) => b.done),
            '读完',
          ) +
          part(
            l.filter((b) => !b.done),
            '还没读完',
          )
    }</div>`;
  })
  .join('')}<p class="sub" id="fe" hidden>${X('没找到')}</p></div>
<div class="fb"><p><span id="fs1" role="status"></span><small>${X('给朋友总数')}</small></p><button${net ? '' : ' class="play"'} id="fo">${X('导出')}</button>${net ? '<button class="play" id="fn"></button>' : ''}</div>${net ? '<div id="fw"></div>' : ''}`;
    // the address, once there is one
    const web = () => {
      const { url, at } = net.at;
      q('#fn').textContent = txt(url ? '更新链接' : '生成链接');
      q('#fw').innerHTML = url
        ? `<span><a href="${E(url)}" target="_blank" rel="noopener">${E(url.replace('https://', ''))}</a><small>${X('链接说明', { 日期: new Date(at).toLocaleString(LANG === 'en' ? 'en-US' : 'zh-CN', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }) })}</small></span><button data-cp>${X('复制')}</button><button data-off>${X('撤下')}</button>`
        : `<small>${X('链接还没有')}</small>`;
    };
    if (net) web();
    // what the open tab shows after searching: covers, or the notes that may go along
    const here = () => all(`[data-p="${tab}"] :is([data-in], .li)`).filter((e) => !e.hidden),
      picked = (e) => (e.dataset.in ? ids.has(e.dataset.in) : yes.has(A[e.control.value]));
    const draw = () => {
      const ok = new Set(free()),
        s = tab === 'note' ? '' : q('#fq').value.trim().toLowerCase(),
        size = (k) => (k === 'note' ? ok.size : B.filter((b) => Export.kind(b) === k).length);
      all('#ft button').forEach((b) => {
        b.setAttribute('aria-pressed', b.dataset.tab === tab);
        b.querySelector('small').textContent = size(b.dataset.tab);
      });
      all('[data-p]').forEach((p) => (p.hidden = p.dataset.p !== tab));
      all('[data-in]').forEach((b) => {
        b.setAttribute('aria-pressed', ids.has(b.dataset.in));
        b.hidden = !b.title.toLowerCase().includes(s);
      });
      all('.fg').forEach((e) => (e.hidden = !e.querySelector('[data-in]:not([hidden])')));
      all('.li').forEach((l) => {
        l.hidden = !ok.has(A[l.control.value]);
        l.control.checked = picked(l);
      });
      const l = here();
      q('.fh').hidden = !tab;
      q('.tools label').hidden = tab === 'note';
      q('#fe').hidden = !tab || l.length > 0 || tab === 'note';
      q('#fc').textContent =
        tab === 'note'
          ? txt('已选几条', { 选: free().filter((n) => yes.has(n)).length })
          : txt('已选几本', { 选: B.filter((b) => Export.kind(b) === tab && ids.has(b.i)).length });
      q('#fa').hidden = !l.length;
      q('#fa').textContent = txt(l.every(picked) ? '全不选' : '全选');
      const go = free().filter((n) => yes.has(n)).length,
        no = !with1(go).length;
      q('#fs1').textContent = !pages().length
        ? txt('至少一页')
        : lines(!no && txt('给朋友放进去', { 书: ids.size, 条: go }), !go && pages().includes('notes') && txt('没选笔记'));
      all('#fo, #fn').forEach((b) => (b.disabled = no));
    };
    const flip = (e, on) => (e.dataset.in ? ids[on ? 'add' : 'delete'](e.dataset.in) : yes[on ? 'add' : 'delete'](A[e.control.value]));
    d.addEventListener('change', (e) => {
      if (e.target.type !== 'checkbox') return;
      if (e.target.closest('.pgs')) return draw();
      flip(e.target.closest('.li'), e.target.checked);
      draw();
    });
    d.addEventListener('input', (e) => e.target.id === 'fq' && draw());
    d.addEventListener('click', (e) => {
      if (e.target === d) return d.close();
      const b = e.target.closest('button');
      if (!b) return;
      if ('cp' in b.dataset) return navigator.clipboard.writeText(net.at.url).then(() => (b.textContent = txt('已复制')));
      if ('off' in b.dataset) {
        if (!confirm(txt('撤下确认'))) return;
        b.disabled = true;
        return net.off().then((ok) => (ok ? (web(), draw()) : ((b.disabled = false), (q('#fs1').textContent = txt('没撤下')))));
      }
      if (b.dataset.tab) {
        tab = b.dataset.tab;
        q('#fl').scrollTop = 0;
      } else if (b.dataset.in) flip(b, !ids.has(b.dataset.in));
      else if (b.id === 'fa') {
        const l = here(),
          on = !l.every(picked);
        l.forEach((x) => flip(x, on));
      } else return;
      draw();
    });
    d.addEventListener('close', () => d.remove());
    const make = (b, on) => {
      store.set('wr-friend', { b: [...ids], p: pages(), n: Object.fromEntries(A.map((n) => [key(n), +yes.has(n)])) });
      const go = free().filter((n) => yes.has(n));
      return send(b, q('#fs1'), Export.only(Export.pare(ids, new Set(go.map((n) => `${n.i} ${n.k} ${n.x}`))), with1(go.length)), on);
    };
    q('#fo').onclick = (e) => make(e.target);
    if (net) q('#fn').onclick = (e) => make(e.target, true).then(web);
    document.body.append(d);
    draw();
    d.showModal();
  },
  // tell(done, all) is called as covers come in; data is what pare and only leave. Returns the file and how many books have no cover
  page: async (tell, data, guest) => {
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
    const { WR, SHELF, YEARS, META, SET, PAGES } = structuredClone(data),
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
    if (!guest) for (const k of Object.keys(localStorage)) if (/^wr-(year|shelf2|pick-.+)$/.test(k)) SAVED[k] = store.get(k);
    SAVED['wr-set'] = SET;

    let raw = '';
    if (window.API && !guest && !PAGES) {
      const z = new Blob([Export.slim(await API.raw())]).stream().pipeThrough(new CompressionStream('gzip'));
      raw = `<script type="text/plain" id="raw">${await b64(await new Response(z).blob())}</script>\n`;
    }
    const head = await text('./'),
      css = await text('style.css'),
      // the pictures of the painted themes: in the file once each, as the style sheet names them
      art = Object.fromEntries(
        await Promise.all(
          [...new Set(css.match(/art\/[\w-]+\.webp/g))].map(async (f) => {
            const r = await fetch(f);
            if (!r.ok) throw Error(f);
            return [f, await b64(await r.blob())];
          }),
        ),
      ),
      list = async (...f) => (await Promise.all(f.map((n) => text(n + '.js')))).map(js).join('');
    const parts = [
      head
        .slice(0, head.indexOf('<script src='))
        .replace('<link rel="stylesheet" href="style.css">', () => `<meta name="robots" content="noindex"><style>${css}</style>`)
        .replaceAll(' data-late', ` onload="this.media='all'"`),
      await list('lib/d3.min', 'lib/topojson.min', 'maps', 'places'),
      js(
        `Object.assign(window, ${json({ SAVED, WR, SHELF, YEARS, META, PAGES, ...(guest && { GUEST: 1 }) })});\nwindow.SHEETS = ${json(sheets)}.map((s) => URL.createObjectURL(new Blob([Uint8Array.from(atob(s), (c) => c.charCodeAt(0))], { type: 'image/jpeg' })));`,
      ),
      js(
        `window.ART = ${json(art)};
document.querySelectorAll('style').forEach((e) => {
  if (e.textContent.includes('url(art/')) e.textContent = e.textContent.replace(/art\\/[\\w-]+\\.webp/g, (f) => ART[f] ? (ART[f] = ART[f].startsWith('blob:') ? ART[f] : URL.createObjectURL(new Blob([Uint8Array.from(atob(ART[f]), (c) => c.charCodeAt(0))], { type: 'image/webp' }))) : f);
});`,
      ),
      await list('text', 'words', 'stamps', 'who', 'map', 'themes', 'app'),
      raw,
      '</body></html>\n',
    ];
    if (!parts[0].includes('<style>')) throw Error('head');
    return [new Blob(parts, { type: 'text/html' }), ids.length - at.size];
  },
};
