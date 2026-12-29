// The hosted version: serves site/ and passes requests on to WeRead, because WeRead only answers its own pages.
// The key arrives with each request and leaves with it. Nothing is stored or logged here.
const GATEWAY = 'https://i.weread.qq.com/api/agent/gateway';
// Read-only calls the page needs, with the parameters each may carry
const CALLS = {
  '/shelf/sync': [],
  '/user/notebooks': ['count', 'lastSort'],
  '/readdata/detail': ['mode', 'baseTime'],
  '/book/info': ['bookId'],
  '/book/readinfo': ['bookId'],
  '/book/chapterinfo': ['bookId'],
  '/book/getprogress': ['bookId'],
  '/review/list/mine': ['bookid', 'count'],
  '/book/bookmarklist': ['bookId'],
};
const COVER = /^((cdn|res)\.weread\.qq\.com|rescdn\.qqmail\.com|(wfqqreader|weread|wehear)-\d+\.(image|file)\.myqcloud\.com)$/;
const MOVED = /^wrco-\d+\.\w+\.gfp\.tencent-cloud\.com$/; // covers of books the reader imported redirect here
const COVERS =
  'https://cdn.weread.qq.com https://res.weread.qq.com https://rescdn.qqmail.com https://*.image.myqcloud.com https://*.file.myqcloud.com https://*.gfp.tencent-cloud.com';
const HEADERS = {
  'Content-Security-Policy': [
    "default-src 'none'",
    "script-src 'self' https://cdn.jsdelivr.net/npm/html2canvas-pro@2.7.0/",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net",
    'font-src https://fonts.gstatic.com https://cdn.jsdelivr.net data:',
    `img-src 'self' data: blob: ${COVERS}`,
    "connect-src 'self' https://query.wikidata.org", // authors' countries, see site/who.js
    "frame-src 'self'",
    "frame-ancestors 'self'",
    "base-uri 'self'",
    "form-action 'none'",
  ].join('; '),
  'Referrer-Policy': 'same-origin',
  'X-Content-Type-Options': 'nosniff',
  'Strict-Transport-Security': 'max-age=31536000',
};
const no = (status) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });

// Our own refusals are 400, 405 and 413, so the page can tell them from WeRead's 401 and 403
async function weread(q, url) {
  if (q.method !== 'POST') return no(405);
  const key = (q.headers.get('Authorization') || '').match(/^Bearer ([\w-]{12,200})$/)?.[1];
  if (q.headers.get('Origin') !== url.origin || !key) return no(400);
  const text = await q.text();
  if (text.length > 1000) return no(413);
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    return no(400);
  }
  const allowed = Object.hasOwn(CALLS, body?.api_name) && CALLS[body.api_name];
  if (!allowed) return no(400);
  const send = { api_name: body.api_name, skill_version: '1.0.7' };
  for (const k of allowed) if (['string', 'number'].includes(typeof body[k])) send[k] = body[k];
  const r = await fetch(GATEWAY, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify(send),
    redirect: 'manual',
  });
  return new Response(r.body, {
    status: r.status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

// WeRead does not always label its pictures, so look at the first bytes
const kind = (b) => {
  const s = String.fromCharCode(...b);
  return s.startsWith('\xff\xd8\xff') ? 'image/jpeg' : s.startsWith('\x89PNG') ? 'image/png' : s.slice(8) === 'WEBP' ? 'image/webp' : '';
};

// Covers for saved images: browsers cannot redraw pictures from another site, so these come through here
async function cover(q, url) {
  let u;
  try {
    u = new URL(url.searchParams.get('url'));
  } catch {
    return no(400);
  }
  if (q.method !== 'GET' || u.protocol !== 'https:' || u.port || !COVER.test(u.hostname)) return no(400);
  let r = await fetch(u.href, { redirect: 'manual' });
  const to = r.status === 302 && URL.parse(r.headers.get('Location'));
  if (to && to.protocol === 'https:' && !to.port && MOVED.test(to.hostname)) r = await fetch(to.href, { redirect: 'manual' });
  if (!r.ok || +r.headers.get('Content-Length') > 4e6) return no(404);
  const body = await r.arrayBuffer(),
    type = kind(new Uint8Array(body, 0, Math.min(12, body.byteLength)));
  if (!type) return no(404);
  return new Response(body, {
    headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=604800', 'X-Content-Type-Options': 'nosniff' },
  });
}

// index.html is shared with the local version; here the data comes from the reader's browser, so web.js starts the page
export function page(html) {
  return html
    .replaceAll(` media="print" onload="this.media='all'"`, ' media="print" data-late')
    .replace(/<script src="data\.js"><\/script>/, '')
    .replace(/<script src="stamps\.js">.*?app\.js"><\/script>/, '<script src="build.js"></script><script src="web.js"></script>');
}

export default {
  async fetch(q, env) {
    const url = new URL(q.url);
    if (url.pathname === '/api/weread') return weread(q, url);
    if (url.pathname === '/cover') return cover(q, url);
    const r = await env.ASSETS.fetch(q);
    if (!r.ok || !(r.headers.get('Content-Type') || '').startsWith('text/html')) return r;
    return new Response(page(await r.text()), {
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', ...HEADERS },
    });
  },
};
