// The four painted themes. Their colours and pictures are in the last block of style.css (site/art/, all painted by a program);
// here the pictures are cut up: the wall behind the year, its traces at the sides of every section, and the columns of the charts.
// Everything takes a document D, as a saved picture is laid out in a copy of the page with another width.
const Themes = (() => {
  // c: where the seams of the wall are, as parts of its width, on a wide screen and on a phone.
  // The pictures of cloth hold ten strips: d, m, l are the dark, medium and light ones, 8 and 9 the accent.
  // main and low: strips for the columns with a number and for those that fill up between them; pale ones are toned down there
  const ART = {
      苔痕: {
        c: [
          [0, 0.052, 0.071, 0.08, 0.131, 0.148, 0.235, 0.3, 0.345, 0.42, 0.535, 0.655, 0.676, 0.735, 0.755, 0.88, 0.905, 0.938, 0.972, 1],
          [
            0, 0.0738, 0.1007, 0.1135, 0.1859, 0.21, 0.2767, 0.3265, 0.361, 0.4185, 0.5067, 0.5987, 0.6148, 0.66, 0.6857, 0.846, 0.8781,
            0.9205, 0.9641, 1,
          ],
        ],
        d: [0, 6],
        m: [1, 3],
        l: [4, 7, 5],
        main: [4, 1, 5, 4, 1, 4, 5, 1, 4, 1, 5, 4],
        low: [6, 0],
        pale: [4, 5],
      },
      墨金: {
        c: [
          [0, 0.071, 0.101, 0.15, 0.163, 0.285, 0.338, 0.47, 0.56, 0.585, 0.655, 0.69, 0.735, 0.795, 0.83, 0.868, 0.88, 0.921, 0.945, 1],
          [
            0, 0.0871, 0.1239, 0.184, 0.2, 0.2965, 0.3384, 0.4429, 0.5141, 0.5339, 0.5892, 0.6169, 0.6525, 0.7, 0.7512, 0.8068, 0.8244,
            0.8844, 0.9195, 1,
          ],
        ],
        d: [0, 2, 7],
        m: [3, 1],
        l: [4, 5],
        main: [3, 7, 3, 2, 7, 3, 2, 3, 7, 3, 2, 7],
        low: [7, 0],
        pale: [5],
      },
      绛紫: {
        c: [
          [0, 0.062, 0.0685, 0.098, 0.117, 0.178, 0.258, 0.3, 0.485, 0.65, 0.665, 0.727, 0.852, 0.8795, 0.915, 0.941, 0.976, 1],
          [
            0, 0.0801, 0.0885, 0.1266, 0.1512, 0.23, 0.2961, 0.3308, 0.4837, 0.62, 0.6363, 0.7036, 0.8393, 0.8692, 0.9077, 0.9359, 0.9739,
            1,
          ],
        ],
        d: [0, 5],
        m: [1, 7, 2],
        l: [6, 4],
        main: [6, 1, 3, 6, 1, 6, 3, 1, 6, 1, 3, 6],
        low: [5, 0],
        pale: [6, 3],
      },
      霁蓝: {
        c: [
          [
            0, 0.058, 0.082, 0.118, 0.15, 0.22, 0.262, 0.3, 0.45, 0.585, 0.6, 0.668, 0.7, 0.728, 0.76, 0.784, 0.845, 0.868, 0.886, 0.903,
            0.9052, 0.93, 1,
          ],
          [
            0, 0.0773, 0.1093, 0.1573, 0.2, 0.2541, 0.2865, 0.3158, 0.4317, 0.5359, 0.5475, 0.6, 0.6386, 0.6723, 0.7108, 0.7398, 0.8133,
            0.841, 0.8627, 0.8831, 0.8858, 0.9157, 1,
          ],
        ],
        d: [0, 5],
        m: [1, 6, 7],
        l: [4, 2],
        main: [6, 4, 7, 2, 1, 4, 2, 6, 4, 1, 2, 6],
        low: [5, 0],
        pale: [4, 3, 2],
      },
    },
    root = document.documentElement,
    on = () => ART[root.dataset.col],
    all = (q, e) => [...e.querySelectorAll(q)],
    rnd = (a) => {
      const x = Math.sin(a * 127.1 + 311.7) * 43758.5453;
      return x - Math.floor(x);
    };

  // The opening: one picture, cut at its seams, so that narrow pieces can come down from above or up from below
  let rising = 0, // counts the openings; while `wait` is set the next one is still loading its picture
    wait = false;
  const scene = (D) => {
    if (wait && D === document) return;
    const o = D.getElementById('open'),
      t = on();
    if (!o) return; // a picture of one section
    all('.sc', o).forEach((e) => e.remove());
    if (!t || !o.offsetWidth) return;
    const { width: W, height: H } = o.getBoundingClientRect(),
      tall = D.defaultView.innerWidth < 768,
      c = t.c[+tall],
      px = (x) => Math.round(x * W),
      wall = c.slice(1).map((b, i) => {
        const a = c[i];
        return `<i class="${b - a < 0.1 ? (i % 2 ? 'w-down' : 'w-up') : ''}" style="--k:${Math.abs(i - c.length + 2)};left:${px(a)}px;width:${px(b) - px(a)}px;background:var(--w-${tall ? 'tall' : 'wall'}) ${-px(a)}px 0/${W}px ${H}px no-repeat"></i>`;
      });
    // the dark wall is light where the title stands: steps of ink under it, the widest just above the words
    if (root.dataset.col === '墨金') {
      const y0 = o.getBoundingClientRect().top,
        y = ((all('#yy .dg', D).at(-1).getBoundingClientRect().bottom + D.getElementById('h1').getBoundingClientRect().top) / 2 - y0) / H;
      (tall
        ? [
            [0.2, 0.76, 0],
            [0, 0.2, 0.56],
          ]
        : [
            [0.31, 0.655, 0],
            [0.655, 0.868, 0.56],
            [0.298, 0.31, 0.3],
          ]
      ).forEach(([a, b, q], i) => {
        const ink = i % 2 ? 'rgb(130 126 108 / 0.16)' : 'rgb(10 10 9 / 0.3)';
        wall.push(
          `<i class="w-foot" style="left:${px(a)}px;width:${px(b) - px(a)}px;top:${((y + (1 - y) * q) * 100).toFixed(2)}%;background:linear-gradient(${ink},${ink}),var(--w-tile) ${-i * 130}px ${-i * 90}px"></i>`,
        );
      });
    }
    o.insertAdjacentHTML('afterbegin', `<div class="sc" aria-hidden="true">${wall.join('')}<u></u></div>`);
  };

  // Where two sections meet, strips of the wall show at the sides: [side, distance from the edge, width (both as parts of the margin),
  // length above the seam, length below it, strip]. No two seams are alike and no side mirrors the other
  const SEAM = [
      [[0, 0, 0.34, 0, 128, 'd'], [0, 0.34, 0.1, 0, 210, 'm'], [0, 0.5, 0.16, 0, 62, 'l'], [1, 0, 0.12, 0, 74, 'l']],
      [[1, 0, 0.24, 84, 176, 'm'], [1, 0.24, 0.3, 132, 20, 'l'], [1, 0.6, 0.06, 0, 128, 'd'], [1, 0.66, 0.014, 58, 128, 'a']],
      [[0, 0, 0.14, 40, 196, 'l'], [0, 0.14, 0.06, 150, 64, 'd'], [0, 0.26, 0.24, 52, 0, 'm'], [1, 0, 0.3, 44, 0, 'l']],
      [[1, 0, 0.3, 190, 60, 'd'], [1, 0.3, 0.12, 66, 150, 'm'], [1, 0.46, 0.2, 118, 0, 'l']],
      [[0, 0, 0.24, 104, 92, 'm'], [0, 0.24, 0.24, 0, 54, 'l'], [0, 0.56, 0.05, 0, 156, 'd'], [0, 0.53, 0.014, 92, 54, 'a']],
      [[1, 0, 0.16, 36, 214, 'l'], [1, 0.16, 0.07, 170, 70, 'd'], [0, 0, 0.36, 30, 0, 'l'], [0, 0.36, 0.1, 58, 0, 'm']],
      [[0, 0, 0.3, 168, 74, 'd'], [0, 0.3, 0.14, 84, 130, 'l'], [1, 0, 0.1, 0, 90, 'm']],
    ], // prettier-ignore
    strip = (k, q) => (k === 'a' ? 8 : on()[k][Math.floor(rnd(q) * on()[k].length)]);
  // Put up once for every section: a list or a sheet that opens later makes the section longer, and the wall behind it stays as it is
  const walls = (D) => {
    const M = all('main', D).find((m) => m.offsetHeight);
    if (!on() || !M) return all('.w-side, .w-edge', D).forEach((e) => e.remove());
    const W = D.documentElement.clientWidth,
      small = W < 768,
      f = small ? 0.6 : 1,
      box = M.querySelector('section:not(.open) > .in'),
      m = small ? 11 : Math.min(190, (W - box.clientWidth) / 2 + parseFloat(D.defaultView.getComputedStyle(box).paddingLeft)),
      from = { 'p-year': -1, 'p-years': 3, 'p-notes': 5, 'p-shelf': 1 }[M.id];
    const piece = ([side, x, w, , , k], q, h, at) => {
      const p = Math.min(63, Math.max(k === 'a' ? 2 : 3, Math.round(w * m)));
      return `<i style="${side ? 'right' : 'left'}:${Math.round(x * m)}px;${at}px;width:${p}px;height:${Math.round(h)}px;background-position:${-(strip(k, q) * 64 + Math.round(rnd(q + 3) * (63 - p)))}px ${-Math.round(rnd(q + 8) * Math.max(0, 258 - h))}px"></i>`;
    };
    all('section', M).forEach((e, j) => {
      const old = e.querySelector('.w-side'),
        key = [root.dataset.col, W, j].join();
      if (D === document && old && e.wall === key) return;
      e.wall = key;
      old?.remove();
      const H = e.offsetHeight,
        q = j * 31 + from * 7 + 40,
        out = [],
        add = (p, n, h, at) => h > 0 && out.push(piece(p, n, h, at));
      if (!H || e.id === 'open') return;
      if (e.id !== 'fin') SEAM[(j + from + 7) % 7].forEach((p, i) => add(p, q + i, Math.min(p[4] * f, H / 2), 'top:0'));
      if (e.id !== 'what') SEAM[(j + from + 8) % 7].forEach((p, i) => add(p, q + 31 + i, Math.min(p[3] * f, H / 2), 'bottom:0'));
      for (let y = 560, n = 0; y < H - 420; y += 470 + Math.round(rnd(q + n++) * 220))
        // long lists: now and then a few more
        SEAM[(n * 3 + from + 8) % 7].forEach((p, i) =>
          add(p, q + 90 + n * 9 + i, (p[3] + p[4]) * f * 0.9, `top:${y + Math.round(rnd(q + n * 5 + i) * 90)}`),
        );
      e.insertAdjacentHTML('beforeend', `<div class="w-side" aria-hidden="true">${out.join('')}</div>`);
    });
    // the passport shows three of them at its outer edge
    const st = M.querySelector('.stamps:not(.pv)'),
      key = root.dataset.col + W;
    if (!st || (D === document && st.wall === key && st.querySelector('.w-edge'))) return;
    st.wall = key;
    all('.w-edge', st).forEach((e) => e.remove());
    const h = st.offsetHeight,
      edge = (k, q, w, css) =>
        `<i class="w-edge" aria-hidden="true" style="${css};width:${w}px;background-position:${-strip(k, q) * 64 - 20}px 0"></i>`;
    st.insertAdjacentHTML(
      'beforeend',
      edge('m', 2, small ? 5 : 15, `right:0;top:0;height:${Math.min(0.64 * h, 250)}px`) +
        edge('d', 5, small ? 3 : 6, `right:${small ? 5 : 15}px;top:0;height:${Math.min(0.27 * h, 120)}px`) +
        edge('l', 4, small ? 6 : 22, `left:0;bottom:0;height:${Math.min(0.38 * h, 180)}px`),
    );
  };

  // The charts are filled from one end to the other. In every month the tallest piece is the one with the number, the others are lower,
  // darker and only fill up. The longest month has the accent, and is a little wider than any other
  const wave = (x) => 0.5 + Math.asin(2 * x - 1) / Math.PI; // they start far apart, then quickly one after another, then far apart again
  const columns = (D) =>
    all('#time .cols', D).forEach((c, ci) => {
      const t = on(),
        W = c.clientWidth,
        key = (t ? root.dataset.col : '') + W;
      if (c.key === key || (!t && !c.key)) return;
      c.key = key;
      const q = [...c.children],
        N = q.length,
        S = W / N,
        hs = q.map((d) => parseFloat(d.querySelector('b').style.height) || 0),
        top = hs.indexOf(Math.max(...hs)),
        mw = hs.map((_, n) => Math.round((0.49 + rnd(ci * 50 + n * 3 + 1) * 0.11) * S) / S); // whole pixels, so that none is rounded up to the widest
      const next = Math.max(...mw.filter((_, n) => n !== top && hs[n]), 0.49);
      mw[top] = next + Math.max(1, Math.round(0.03 * next * S)) / S;
      q.forEach((d, n) => {
        const b = d.querySelector('b'),
          em = d.querySelector('em'),
          h = hs[n],
          low = h < 20;
        b.replaceChildren();
        em.style.transform = '';
        d.classList.toggle('w-low', !!t && low);
        d.classList.toggle('w-top', !!t && n === top && h > 0);
        if (!t) return;
        const z = ci * 100 + n * 11,
          w0 = wave(N > 1 ? n / (N - 1) : 0) * 1150,
          out = [];
        // x0 to x1 of the month's place, the height as a part of the column, the strip, when it starts after the month does, how long it grows
        const add = (x0, x1, y, s, wait, ms, cls = '') => {
          const l = Math.round(x0 * S),
            w = Math.max(1, Math.round(x1 * S) - l),
            f = Math.max(1, (w + 1) / 63);
          out.push(
            `<i class="${cls || (t.pale.includes(s) ? 'w-pale' : '')}" style="left:${l}px;width:${w}px;height:${y};--t:${Math.round(ms)}ms;--d:${Math.round(w0 + wait)}ms;background-size:${Math.round(640 * f)}px 260px;background-position:${-Math.round(s * 64 * f + rnd(z + out.length * 5) * Math.max(0, 63 * f - w))}px 0"></i>`,
          );
        };
        // a month with little or nothing: something far away and dim stands behind it, so that the row has no hole
        if (low)
          [0, 1].forEach((i) => {
            const near = hs[n + (i ? 1 : -1)] || hs[n + (i ? 2 : -2)] || 50;
            add(
              ...(i ? [0.42, 1] : [0, 0.42]),
              Math.round((near / 100) * (0.46 + rnd(z + 20 + i) * 0.16) * c.clientHeight) + 'px',
              t.low[0],
              i * 120,
              1600,
              'w-far',
            );
          });
        if (h) {
          const big = n === top,
            m = mw[n],
            rest = 1 - m,
            way = Math.floor(rnd(z + 1) * 4), // the number stands left, right, in between, or right behind two steps
            at = [0, rest, rest * (0.35 + rnd(z + 3) * 0.3), rest][way],
            h1 = low ? 0.8 : 0.6 + rnd(z + 5) * 0.28,
            h2 = low ? 0.55 : h1 * (0.52 + rnd(z + 7) * 0.24),
            pc = (x) => Math.round(x * 1000) / 10 + '%',
            fill = (x0, x1, i) => add(x0, x1, pc(i ? h2 : h1), t.low[i], 200 + i * 120 + rnd(z + 6 + i) * 240, 1400 + rnd(z + 8 + i) * 500);
          if (way === 0) fill(m, 1, 0);
          else if (way === 1) fill(0, rest, 0);
          else if (way === 2) {
            fill(0, at, 0);
            fill(at + m, 1, 1);
          } else {
            fill(0, rest * 0.45, 1);
            fill(rest * 0.45, rest, 0);
          }
          add(at, at + m, '100%', big ? 9 : t.main[(n + ci * 5) % 12], big ? 1570 - w0 : 60 + rnd(z + 18) * 120, big ? 1900 : 1500);
          em.style.transform = `translateX(${((at + m / 2 - 0.5) * S).toFixed(1)}px)`;
          const end = Math.round(big ? 2750 : w0 + 1150); // the numbers come when the column has grown
          d.style.setProperty('--e', end + 'ms');
          all('small', c.nextElementSibling.children[n]).forEach((x) => x.style.setProperty('--e', end + 200 + 'ms'));
        }
        b.innerHTML = out.join('') + '<u></u>';
      });
    });

  // Every blank cover and every finished day shows another part of its picture; the totals get a piece of cloth behind them
  const small = (D) => {
    if (!on()) return;
    const set = (e, a, b) => {
      e.style.setProperty('--tx', a);
      e.style.setProperty('--ty', b);
    };
    all('#yy .dg > :is(i, s)', D).forEach((e, k) => e.style.getPropertyValue('--tx') || set(e, -Math.round(rnd(k) * 400) + 'px', -Math.round(rnd(k + 77) * 300) + 'px')); // prettier-ignore
    all('.cal i.f', D).forEach((e, k) => e.style.getPropertyValue('--tx') || set(e, Math.round(rnd(k + 5) * 100) + '%', Math.round(rnd(k + 9) * 100) + '%')); // prettier-ignore
    all('#when .big > div', D).forEach((e) => e.querySelector('u') || e.insertAdjacentHTML('beforeend', '<u></u><u></u>'));
  };

  const paint = (D = document) => {
    small(D);
    columns(D);
    walls(D);
    scene(D);
  };

  // Light or dark, as the page is on screen: chosen in Settings, else by the site around the page, else by the computer
  const sys = matchMedia('(prefers-color-scheme: dark)'),
    look = () => {
      root.toggleAttribute('data-th', !!on());
      root.toggleAttribute('data-dk', (root.dataset.look || root.dataset.theme || (sys.matches ? 'dark' : '')) === 'dark');
    };
  // The list at the side stands on whatever ground is behind it
  const side = () => {
    const x = document.getElementById('ix'),
      y = innerHeight / 2,
      s = on() && all('#body section', document).find((e) => e.getBoundingClientRect().bottom > y);
    x.classList.toggle('w-dark', !!s && s.getBoundingClientRect().top < y && getComputedStyle(s).colorScheme === 'dark');
  };
  // The wall is put together once, every time the year turns over, as soon as its picture is there
  const pic = (v) => {
    const i = new Image();
    i.src =
      getComputedStyle(root)
        .getPropertyValue(v)
        .match(/url\(["']?(.*?)["']?\)/)?.[1] || '';
    return i.decode().catch(() => {});
  };
  const rise = async () => {
    if (!on()) return;
    wait = true;
    const id = ++rising,
      o = document.getElementById('open');
    o.classList.remove('rise');
    all('.sc', o).forEach((e) => e.remove());
    await Promise.race([
      Promise.all([pic(innerWidth < 768 ? '--w-tall' : '--w-wall'), pic('--w-tile')]),
      new Promise((r) => setTimeout(r, 1500)),
    ]);
    if (id !== rising) return;
    wait = false;
    scene(document);
    o.classList.add('rise');
  };

  const start = () => {
    let was = '',
      size = '',
      due = 0;
    // sections get longer and shorter: a list opens, another view is chosen, the window changes
    const later = () => {
      cancelAnimationFrame(due);
      due = requestAnimationFrame(() => {
        const k = [root.dataset.col, root.clientWidth, ...all('main section', document).map((e) => e.offsetHeight)].join();
        if (k === was) return;
        was = k;
        walls(document);
        side();
      });
    };
    const see = new ResizeObserver(() => {
      columns(document);
      later();
      const o = document.getElementById('open'),
        k = o.offsetWidth + ' ' + o.offsetHeight;
      if (k !== size && (size = k)) scene(document);
    });
    [...all('main', document), document.getElementById('open')].forEach((e) => see.observe(e));
    new MutationObserver(() => {
      small(document);
      columns(document);
      later();
    }).observe(document.getElementById('body'), { childList: true, subtree: true });
    new MutationObserver(() => (look(), side())).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    sys.addEventListener('change', () => (look(), side()));
    addEventListener('scroll', side, { passive: true });
    paint();
  };
  return { names: Object.keys(ART), look, small: () => small(document), paint, rise, start };
})();
