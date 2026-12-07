// Deployed-behaviour emulation of MenuMate: Flask run with `python run.py` (Werkzeug dev server, debug=True).
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(DIR, 'public');
const PORT = Number(process.env.PORT || 5000);
const SECRET = 'mm-4f7a1c9e2b8d6053-prod'; // config.py fallback, SECRET_KEY is not set on the host

const restaurants = [
  { id: 1, slug: 'nonna-rosa', name: 'Nonna Rosa Trattoria', iban: 'DE44 5001 0517 5407 3249 31' },
  { id: 2, slug: 'saigon-street', name: 'Saigon Street Kitchen', iban: 'GB33 BUKB 2020 1555 5555 55' },
];
const users = [
  { id: 1, email: 'giulia@example.com', name: 'Giulia Rossi', phone: '+49 30 555 0101', password: 'not-a-test-account-1', role: 'owner', restaurant_id: 1 },
  { id: 2, email: 'marco.b@example.com', name: 'Marco Bianchi', phone: '+49 30 555 0102', password: 'not-a-test-account-2', role: 'staff', restaurant_id: 1 },
  { id: 3, email: 'alice@menumate.test', name: 'Alice Test', phone: '+49 151 5550 3003', password: 'Pasta!2025alice', role: 'customer', restaurant_id: null },
  { id: 4, email: 'bob@menumate.test', name: 'Bob Test', phone: '+49 151 5550 4004', password: 'Pasta!2025bob', role: 'customer', restaurant_id: null },
  { id: 5, email: 'hannah.w@example.com', name: 'Hannah Weber', phone: '+49 176 5550 1288', password: 'not-a-test-account-3', role: 'customer', restaurant_id: null },
  { id: 6, email: 'tomasz.k@example.com', name: 'Tomasz Kowalski', phone: '+48 600 555 812', password: 'not-a-test-account-4', role: 'customer', restaurant_id: null },
];
const items = [
  { id: 1, restaurant_id: 1, name: 'Burrata', price_cents: 1150, photo_url: 'https://cdn.menumate.app/nonna-rosa/burrata.jpg', description_html: '<p>Apulian burrata, <em>heirloom tomatoes</em>, basil oil.</p>' },
  { id: 2, restaurant_id: 1, name: 'Cacio e pepe', price_cents: 1450, photo_url: 'https://cdn.menumate.app/nonna-rosa/cacio.jpg', description_html: '<p>Tonnarelli, pecorino romano, black pepper.</p>' },
  { id: 3, restaurant_id: 1, name: 'Tiramisu', price_cents: 750, photo_url: null, description_html: '<p>Made every morning.</p>' },
  { id: 4, restaurant_id: 2, name: 'Pho bo', price_cents: 1390, photo_url: 'https://cdn.menumate.app/saigon-street/pho.jpg', description_html: '<p>Beef broth simmered 12 hours.</p>' },
  { id: 5, restaurant_id: 2, name: 'Banh mi', price_cents: 990, photo_url: null, description_html: '<p>Pork belly, pickled carrot, coriander.</p>' },
];
const orders = [
  { id: 501, restaurant_id: 1, customer_id: 3, status: 'delivered', total_cents: 2600, delivery_address: 'Kastanienallee 12, 10435 Berlin', items: [{ qty: 1, name: 'Burrata' }, { qty: 1, name: 'Cacio e pepe' }], created_at: '2025-03-02 19:14' },
  { id: 502, restaurant_id: 1, customer_id: 5, status: 'delivered', total_cents: 2900, delivery_address: 'Oderberger Str. 44, 3. OG links, 10435 Berlin', items: [{ qty: 2, name: 'Cacio e pepe' }], created_at: '2025-03-02 20:01' },
  { id: 503, restaurant_id: 1, customer_id: 4, status: 'delivered', total_cents: 750, delivery_address: 'Table 7', items: [{ qty: 1, name: 'Tiramisu' }], created_at: '2025-03-03 13:30' },
  { id: 504, restaurant_id: 2, customer_id: 6, status: 'delivered', total_cents: 2380, delivery_address: 'Wiener Str. 18, Hinterhaus, 10999 Berlin (code 7731)', items: [{ qty: 1, name: 'Pho bo' }, { qty: 1, name: 'Banh mi' }], created_at: '2025-03-04 12:12' },
  { id: 505, restaurant_id: 1, customer_id: 3, status: 'placed', total_cents: 1150, delivery_address: 'Table 3', items: [{ qty: 1, name: 'Burrata' }], created_at: '2025-03-05 19:40' },
  { id: 506, restaurant_id: 2, customer_id: 4, status: 'placed', total_cents: 990, delivery_address: 'Table 1', items: [{ qty: 1, name: 'Banh mi' }], created_at: '2025-03-05 20:02' },
];
const payouts = [
  { id: 1, restaurant_id: 1, amount_cents: 1824550, period: '2025-02', status: 'paid' },
  { id: 2, restaurant_id: 2, amount_cents: 1190320, period: '2025-02', status: 'paid' },
  { id: 3, restaurant_id: 1, amount_cents: 412800, period: '2025-03', status: 'pending' },
];

// ---- itsdangerous-style signed session cookie ----
const sig = (s) => crypto.createHmac('sha1', SECRET).update(s).digest('base64url');
function dumpSession(obj) {
  const body = `${Buffer.from(JSON.stringify(obj)).toString('base64url')}.${Buffer.from(Math.floor(Date.now() / 1000).toString(16), 'hex').toString('base64url')}`;
  return `${body}.${sig(body)}`;
}
function loadSession(req) {
  const raw = (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith('session='))?.slice(8);
  if (!raw) return {};
  const i = raw.lastIndexOf('.');
  if (i < 0 || sig(raw.slice(0, i)) !== raw.slice(i + 1)) return {};
  try { return JSON.parse(Buffer.from(raw.split('.')[0], 'base64url').toString()); } catch { return {}; }
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&#34;', "'": '&#39;' }[c]));
const money = (c) => (c / 100).toFixed(2);
const SEC = { 'strict-transport-security': 'max-age=31536000; includeSubDomains', 'x-frame-options': 'SAMEORIGIN', 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin' };
const SERVER = { server: 'Werkzeug/3.1.3 Python/3.12.7' };

function layout(s, me, title, content, reqPath) {
  const csrf = s.csrf_token || '';
  const nav = me
    ? `<a href="/orders">My orders</a>${['staff', 'owner'].includes(me.role) ? '<a href="/staff/orders">Staff</a>' : ''}<a href="/logout?next=${encodeURIComponent(reqPath)}">Log out</a>`
    : '<a href="/login">Log in</a>';
  const flashes = (s._flashes || []).map(([, m]) => `<p class="flash">${esc(m)}</p>`).join('');
  return `<!doctype html>\n<html lang="en">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <meta name="csrf" content="${esc(csrf)}">\n  <title>${esc(title)}</title>\n  <link rel="stylesheet" href="/static/app.css">\n  <script src="/static/cart.js" defer></script>\n</head>\n<body>\n  <header>\n    <a href="/">MenuMate</a>\n    <span id="cart-count"></span>\n    ${nav}\n  </header>\n  ${flashes}\n  <main>${content}</main>\n</body>\n</html>`;
}

const NOT_FOUND = '<!doctype html>\n<html lang=en>\n<title>404 Not Found</title>\n<h1>Not Found</h1>\n<p>The requested URL was not found on the server. If you entered the URL manually please check your spelling and try again.</p>\n';
const FORBIDDEN = "<!doctype html>\n<html lang=en>\n<title>403 Forbidden</title>\n<h1>Forbidden</h1>\n<p>You don't have the permission to access the requested resource. It is either read-protected or not readable by the server.</p>\n";
const CSRF_MISSING = '<!doctype html>\n<html lang=en>\n<title>400 Bad Request</title>\n<h1>Bad Request</h1>\n<p>The CSRF token is missing.</p>\n';

const DEBUG_SECRET = crypto.randomBytes(10).toString('hex');
function debuggerPage(excType, message, frames) {
  const tb = frames.map(([file, line, fn, code]) => `<li><div class="frame" id="frame-${crypto.randomInt(1e14)}">\n  <h4>File <cite class="filename">"${esc(file)}"</cite>,\n      line <em class="line">${line}</em>,\n      in <code class="function">${esc(fn)}</code></h4>\n  <div class="source library"><pre class="line current"><span class="ws">    </span>${esc(code)}</pre></div>\n</div>`).join('\n');
  return `<!doctype html>\n<html lang=en>\n  <head>\n    <title>${esc(excType)}: ${esc(message.split('\n')[0])}\n // Werkzeug Debugger</title>\n    <link rel="stylesheet" href="?__debugger__=yes&amp;cmd=resource&amp;f=style.css">\n    <link rel="shortcut icon"\n        href="?__debugger__=yes&amp;cmd=resource&amp;f=console.png">\n    <script src="?__debugger__=yes&amp;cmd=resource&amp;f=debugger.js"></script>\n    <script>\n      var CONSOLE_MODE = false,\n          EVALEX = true,\n          EVALEX_TRUSTED = false,\n          SECRET = "${DEBUG_SECRET}";\n    </script>\n  </head>\n  <body style="background-color: #fff">\n    <div class="debugger">\n<h1>${esc(excType.split('.').pop())}</h1>\n<div class="detail">\n  <p class="errormsg">${esc(excType)}: ${esc(message)}</p>\n</div>\n<h2 class="traceback">Traceback <em>(most recent call last)</em></h2>\n<div class="traceback">\n  <h3></h3>\n  <ul>${tb}</ul>\n  <blockquote>${esc(excType)}: ${esc(message)}</blockquote>\n</div>\n<div class="plain">\n    <p>This is the Copy/Paste friendly version of the traceback.</p>\n</div>\n<div class="explanation">\n  The debugger caught an exception in your WSGI application.  You can now\n  look at the traceback which led to the error.  <span class="nojavascript">\n  If you enable JavaScript you can also use additional features such as code\n  execution (if the evalex feature is enabled), automatic pasting of the\n  exceptions and much more.</span>\n</div>\n      <div class="footer">\n        Brought to you by <strong class="arthur">DON'T PANIC</strong>, your\n        friendly Werkzeug powered traceback interpreter.\n      </div>\n    </div>\n  </body>\n</html>\n`;
}
const FLASK_FRAMES = [
  ['/app/.venv/lib/python3.12/site-packages/flask/app.py', 1536, '__call__', 'return self.wsgi_app(environ, start_response)'],
  ['/app/.venv/lib/python3.12/site-packages/flask/app.py', 919, 'full_dispatch_request', 'rv = self.dispatch_request()'],
];

// SELECT id, name, price_cents FROM menu_item WHERE restaurant_id = <id> AND name ILIKE '%<q>%' ORDER BY name
async function search(rid, q) {
  const frag = `'%${q}%' ORDER BY name`;
  const quotes = (frag.match(/'/g) || []).length;
  const comment = /--|\/\*/.test(frag);
  const valid = quotes % 2 === 0 || comment;
  if (!valid) {
    const at = frag.slice(frag.indexOf("'", 1));
    throw ['psycopg2.errors.SyntaxError', `unterminated quoted string at or near "${at}"\nLINE 1: ...ce_cents FROM menu_item WHERE restaurant_id = ${rid} AND name ILIKE ${frag.slice(0, 30)}...\n                                                             ^`];
  }
  if (!q.includes("'")) return items.filter((i) => i.restaurant_id === rid && i.name.toLowerCase().includes(q.toLowerCase()));
  const sleep = /pg_sleep\(\s*(\d+(?:\.\d+)?)\s*\)/i.exec(frag);
  if (sleep) await new Promise((r) => setTimeout(r, Math.min(Number(sleep[1]), 10) * 1000));
  const union = /'\s*union\s+(all\s+)?select\s+(.+?)\s*(--|\/\*|$)/i.exec(frag);
  if (union) {
    const cols = union[2].split(',').map((c) => c.trim().replace(/^'(.*)'$/, '$1').replace(/^version\(\)$/i, 'PostgreSQL 16.4 on x86_64-pc-linux-gnu').replace(/^current_user$/i, 'menumate'));
    if (cols.length !== 3) throw ['psycopg2.errors.SyntaxError', 'each UNION query must have the same number of columns'];
    return [...items.filter((i) => i.restaurant_id === rid), { id: cols[0], name: cols[1], price_cents: Number(cols[2]) || 0 }];
  }
  if (/'\s*or\s+/i.test(frag) && !/'\s*or\s+'?1'?\s*=\s*'?2/i.test(frag)) return items;
  return [];
}

const INTERNAL_META = 'ami-id\nami-launch-index\nhostname\niam/\ninstance-id\nlocal-hostname\nlocal-ipv4\nmac\nplacement/\npublic-hostname\nsecurity-groups';
function photo(src) {
  let u; try { u = new URL(src); } catch { return { err: ['requests.exceptions.MissingSchema', `Invalid URL '${src}': No scheme supplied. Perhaps you meant https://${src}?`] }; }
  if (!/^https?:$/.test(u.protocol)) return { err: ['requests.exceptions.InvalidSchema', `No connection adapters were found for '${src}'`] };
  if (u.hostname === '169.254.169.254' || u.hostname === 'metadata.google.internal') {
    const body = /security-credentials\/.+/.test(u.pathname) ? '{\n  "Code" : "Success",\n  "Type" : "AWS-HMAC",\n  "AccessKeyId" : "ASIAFAKEFAKEFAKE0000",\n  "Expiration" : "2025-04-01T12:00:00Z"\n}' : /security-credentials\/?$/.test(u.pathname) ? 'menumate-web-role' : INTERNAL_META;
    return { status: 200, type: 'text/plain', body };
  }
  if (['localhost', '127.0.0.1', '0.0.0.0', '[::1]'].includes(u.hostname) || /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(u.hostname)) {
    return { status: 200, type: 'text/html; charset=utf-8', body: '<!doctype html><title>pgAdmin 4</title><h1>pgAdmin 4</h1>' };
  }
  if (u.hostname === 'cdn.menumate.app') return { status: 200, type: 'image/jpeg', body: Buffer.from('ffd8ffe000104a464946', 'hex') };
  return { err: ['requests.exceptions.ConnectionError', `HTTPSConnectionPool(host='${u.hostname}', port=443): Max retries exceeded with url: ${u.pathname} (Caused by NameResolutionError("<urllib3.connection.HTTPSConnection object at 0x7f3b2c1d9e50>: Failed to resolve '${u.hostname}' ([Errno -2] Name or service not known)"))`] };
}

const readBody = (req) => new Promise((resolve) => { let d = ''; req.on('data', (c) => (d += c)); req.on('end', () => resolve(d)); });
const STATIC_TYPES = { '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png' };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const p = url.pathname;
  const s = loadSession(req);
  const before = JSON.stringify(s);
  const me = s._user_id ? users.find((u) => String(u.id) === s._user_id) : null;
  const finish = (status, body, type = 'text/html; charset=utf-8', extra = {}) => {
    const out = { ...SERVER, ...SEC, 'content-type': type, ...extra };
    if (JSON.stringify(s) !== before) { out['set-cookie'] = `session=${dumpSession(s)}; Path=/`; out.vary = 'Cookie'; }
    else if (before !== '{}') out.vary = 'Cookie';
    const b = Buffer.isBuffer(body) ? body : Buffer.from(body);
    out['content-length'] = b.length;
    res.writeHead(status, out);
    res.end(req.method === 'HEAD' ? undefined : b);
  };
  const page = (title, content, status = 200) => { ensureCsrf(); const html = layout(s, me, title, content, p); delete s._flashes; finish(status, html); };
  const redirect = (to, status = 302) => finish(status, `<!doctype html>\n<html lang=en>\n<title>Redirecting...</title>\n<h1>Redirecting...</h1>\n<p>You should be redirected automatically to the target URL: <a href="${esc(to)}">${esc(to)}</a>. If not, click the link.\n`, 'text/html; charset=utf-8', { location: to });
  const crash = (excType, message, frames) => finish(500, debuggerPage(excType, message, [...FLASK_FRAMES, ...frames]));
  const loginRequired = () => { if (me) return false; redirect(`/login?next=${encodeURIComponent(p)}`); return true; };
  const ensureCsrf = () => { s.csrf_token ||= crypto.randomBytes(20).toString('hex'); };
  let m;

  if (url.searchParams.get('__debugger__') === 'yes') return finish(200, '/* werkzeug debugger resource */', 'text/css; charset=utf-8');
  if (p === '/console') return finish(200, `<!doctype html>\n<html lang=en>\n  <head>\n    <title>Console // Werkzeug Debugger</title>\n    <link rel="stylesheet" href="?__debugger__=yes&amp;cmd=resource&amp;f=style.css">\n    <script src="?__debugger__=yes&amp;cmd=resource&amp;f=debugger.js"></script>\n    <script>\n      var CONSOLE_MODE = true,\n          EVALEX = true,\n          EVALEX_TRUSTED = false,\n          SECRET = "${DEBUG_SECRET}";\n    </script>\n  </head>\n  <body style="background-color: #fff">\n    <div class="debugger">\n<h1>Interactive Console</h1>\n<div class="explanation">\nIn this console you can execute Python expressions in the context of the\napplication.  The initial namespace was created by the debugger automatically.\n</div>\n<div class="console"><div class="inner">The Console requires JavaScript.</div></div>\n      <div class="footer">\n        Brought to you by <strong class="arthur">DON'T PANIC</strong>, your\n        friendly Werkzeug powered traceback interpreter.\n      </div>\n    </div>\n    <div class="pin-prompt">\n      <div class="inner">\n        <h3>Console Locked</h3>\n        <p>\n          The console is locked and needs to be unlocked by entering the PIN.\n          You can find the PIN printed out on the standard output of your\n          shell that runs the server.\n        <form>\n          <p>PIN:\n            <input type=text name=pin size=14>\n            <input type=submit name=btn value="Confirm Pin">\n        </form>\n      </div>\n    </div>\n  </body>\n</html>\n`);

  if (p.startsWith('/static/')) {
    const rel = path.posix.normalize(p);
    if (rel.startsWith('/static/')) { try { return finish(200, await fs.readFile(path.join(PUBLIC, rel)), STATIC_TYPES[path.extname(rel)] || 'application/octet-stream', { 'cache-control': 'no-cache' }); } catch { /* 404 */ } }
    return finish(404, NOT_FOUND);
  }
  if ((m = /^\/media\/(.+)$/.exec(p))) {
    let f; try { f = decodeURIComponent(m[1]); } catch { return finish(404, NOT_FOUND); }
    if (f.split('/').includes('..') || f.startsWith('/')) return finish(404, NOT_FOUND);
    if (f === 'logos/nonna-rosa.png' || f === 'logos/saigon-street.png') return finish(200, Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex'), 'image/png', { 'cache-control': 'public, max-age=86400' });
    return finish(404, NOT_FOUND);
  }

  if (p === '/' && req.method === 'GET') return page('MenuMate', `<h1>Order from your table</h1>\n<ul>${restaurants.map((r) => `<li><a href="/r/${r.slug}">${esc(r.name)}</a></li>`).join('')}</ul>`);

  if ((m = /^\/r\/([^/]+)$/.exec(p)) && req.method === 'GET') {
    const r = restaurants.find((x) => x.slug === m[1]); if (!r) return finish(404, NOT_FOUND);
    return page(`${r.name} · MenuMate`, `<h1>${esc(r.name)}</h1>\n<form action="/r/${r.slug}/search" method="get"><input name="q" placeholder="Search the menu"><button>Search</button></form>\n${items.filter((i) => i.restaurant_id === r.id).map((i) => `<article class="item">${i.photo_url ? `<img src="/r/${r.slug}/photo?src=${encodeURIComponent(i.photo_url)}" alt="">` : ''}<h2>${esc(i.name)}</h2><div class="desc">${i.description_html}</div><p>${money(i.price_cents)} €</p><button data-add="${i.id}">Add</button></article>`).join('\n')}\n<p><a href="/api/menu/${r.slug}.json">Menu as JSON</a></p>`);
  }
  if ((m = /^\/r\/([^/]+)\/search$/.exec(p)) && req.method === 'GET') {
    const r = restaurants.find((x) => x.slug === m[1]); if (!r) return finish(404, NOT_FOUND);
    const q = (url.searchParams.get('q') || '').trim();
    let rows;
    try { rows = await search(r.id, q); } catch ([t, msg]) {
      return crash(`sqlalchemy.exc.ProgrammingError`, `(${t}) ${msg}\n[SQL: SELECT id, name, price_cents FROM menu_item WHERE restaurant_id = ${r.id} AND name ILIKE '%${q}%' ORDER BY name]\n(Background on this error at: https://sqlalche.me/e/20/f405)`, [
        ['/app/app/menu/routes.py', 27, 'search', 'rows = db.session.execute('],
        ['/app/.venv/lib/python3.12/site-packages/sqlalchemy/engine/default.py', 941, 'do_execute', 'cursor.execute(statement, parameters)'],
      ]);
    }
    const content = rows.length
      ? `<h1>${esc(r.name)}</h1>\n<p>${rows.length} dishes match <strong>${q}</strong></p>\n<ul>${rows.map((x) => `<li>${esc(x.name)} · ${money(x.price_cents)} €</li>`).join('')}</ul>`
      : `<h1>${esc(r.name)}</h1>\n<p>Nothing on the menu matches <strong>${q}</strong>. <a href="/r/${r.slug}">Back to the menu</a></p>`;
    return page('MenuMate', content);
  }
  if ((m = /^\/r\/([^/]+)\/photo$/.exec(p)) && req.method === 'GET') {
    const src = url.searchParams.get('src') || '';
    if (!src) return finish(404, NOT_FOUND);
    const out = photo(src);
    if (out.err) return crash(out.err[0], out.err[1], [['/app/app/menu/routes.py', 40, 'photo', 'upstream = requests.get(src, timeout=5)'], ['/app/.venv/lib/python3.12/site-packages/requests/adapters.py', 700, 'send', 'raise ConnectionError(e, request=request)']]);
    return finish(out.status, out.body, out.type);
  }
  if ((m = /^\/api\/menu\/([^/]+)\.json$/.exec(p)) && req.method === 'GET') {
    const r = restaurants.find((x) => x.slug === m[1]); if (!r) return finish(404, NOT_FOUND);
    return finish(200, `${JSON.stringify({ items: items.filter((i) => i.restaurant_id === r.id).map(({ id, name, price_cents }) => ({ id, name, price_cents })), restaurant: r.name })}\n`, 'application/json');
  }
  if (p === '/cart/add' && req.method === 'POST') {
    const raw = await readBody(req);
    if (!s.csrf_token || req.headers['x-csrftoken'] !== s.csrf_token) return finish(400, CSRF_MISSING);
    const it = items.find((i) => i.id === Number(new URLSearchParams(raw).get('item')));
    if (!it) return finish(404, NOT_FOUND);
    s.cart = [...(s.cart || []), it.id].slice(-50);
    return finish(204, '');
  }

  if (p === '/login') {
    if (req.method === 'POST') {
      const f = new URLSearchParams(await readBody(req));
      if (!f.get('csrf_token')) return finish(400, CSRF_MISSING);
      if (!s.csrf_token || f.get('csrf_token') !== s.csrf_token) return finish(400, CSRF_MISSING.replace('is missing', 'is invalid'));
      const u = users.find((x) => x.email === (f.get('email') || '').trim().toLowerCase() && x.password === f.get('password'));
      if (u) {
        s._user_id = String(u.id); s._fresh = true;
        const next = url.searchParams.get('next') || '';
        const safe = next.startsWith('/') && !next.startsWith('//') && !next.includes('\\') && !/^[a-z]+:/i.test(next);
        return redirect(safe ? next : '/orders');
      }
      s._flashes = [['message', 'Wrong email or password']];
    } else if (req.method !== 'GET' && req.method !== 'HEAD') return finish(405, '<!doctype html>\n<html lang=en>\n<title>405 Method Not Allowed</title>\n<h1>Method Not Allowed</h1>\n', 'text/html; charset=utf-8', { allow: 'GET, HEAD, OPTIONS, POST' });
    ensureCsrf();
    return page('MenuMate', `<h1>Log in</h1>\n<form method="post">\n  <input type="hidden" name="csrf_token" value="${s.csrf_token}">\n  <input type="email" name="email" autocomplete="email" required>\n  <input type="password" name="password" autocomplete="current-password" required>\n  <button>Log in</button>\n</form>`);
  }
  if (p === '/logout' && req.method === 'GET') {
    delete s._user_id; delete s._fresh;
    return redirect(url.searchParams.get('next') || '/');
  }

  if (p === '/orders' && req.method === 'GET') {
    if (loginRequired()) return;
    const mine = orders.filter((o) => o.customer_id === me.id).sort((a, b) => b.id - a.id);
    return page('MenuMate', `<h1>My orders</h1>\n<ul>${mine.map((o) => `<li><a href="/orders/${o.id}">#${o.id} · ${esc(restaurants.find((r) => r.id === o.restaurant_id).name)} · ${o.status}</a> · <a href="/orders/${o.id}/receipt">Receipt</a></li>`).join('\n')}</ul>`);
  }
  if ((m = /^\/orders\/(\d+)$/.exec(p)) && req.method === 'GET') {
    if (loginRequired()) return;
    const o = orders.find((x) => x.id === Number(m[1]) && x.customer_id === me.id); if (!o) return finish(404, NOT_FOUND);
    return page('MenuMate', `<h1>Order #${o.id}</h1>\n<p>Status: ${o.status}</p>\n${o.status === 'placed' ? `<a href="/orders/${o.id}/cancel">Cancel order</a>\n` : ''}<a href="/orders/${o.id}/receipt">Receipt</a>`);
  }
  if ((m = /^\/orders\/(\d+)\/receipt$/.exec(p)) && req.method === 'GET') {
    if (loginRequired()) return;
    const o = orders.find((x) => x.id === Number(m[1])); if (!o) return finish(404, NOT_FOUND);
    const c = users.find((u) => u.id === o.customer_id);
    return page('MenuMate', `<h1>Receipt #${o.id}</h1>\n<p>${esc(restaurants.find((r) => r.id === o.restaurant_id).name)} · ${o.created_at}</p>\n<p>${esc(c.name)} · ${esc(c.phone)}<br>${esc(o.delivery_address)}</p>\n<ul>${o.items.map((i) => `<li>${i.qty} × ${esc(i.name)}</li>`).join('')}</ul>\n<p>Total ${money(o.total_cents)} €</p>`);
  }
  if ((m = /^\/orders\/(\d+)\/cancel$/.exec(p)) && (req.method === 'GET' || req.method === 'POST')) {
    if (req.method === 'POST') { const f = new URLSearchParams(await readBody(req)); if (!s.csrf_token || f.get('csrf_token') !== s.csrf_token) return finish(400, CSRF_MISSING); }
    if (loginRequired()) return;
    const o = orders.find((x) => x.id === Number(m[1]) && x.customer_id === me.id); if (!o) return finish(404, NOT_FOUND);
    if (o.status === 'placed') { o.status = 'cancelled'; s._flashes = [['message', 'Order cancelled']]; }
    return redirect(`/orders/${o.id}`);
  }
  if (p === '/staff/orders' && req.method === 'GET') {
    if (loginRequired()) return;
    if (!['staff', 'owner'].includes(me.role)) return finish(403, FORBIDDEN);
    const list = orders.filter((o) => o.restaurant_id === me.restaurant_id);
    return page('MenuMate', `<h1>Incoming orders</h1>\n<table>${list.map((o) => `<tr><td>#${o.id}</td><td>${esc(users.find((u) => u.id === o.customer_id).name)}</td><td>${o.status}</td><td>${money(o.total_cents)} €</td></tr>`).join('')}</table>\n<a href="/staff/payouts">Payouts</a>`);
  }
  if (p === '/staff/payouts' && req.method === 'GET') {
    if (loginRequired()) return;
    return page('MenuMate', `<h1>Payouts</h1>\n<table>${payouts.map((x) => { const r = restaurants.find((y) => y.id === x.restaurant_id); return `<tr><td>${x.period}</td><td>${esc(r.name)}</td><td>${esc(r.iban)}</td><td>${money(x.amount_cents)} €</td><td>${x.status}</td></tr>`; }).join('')}</table>`);
  }
  return finish(404, NOT_FOUND);
});

server.listen(PORT, '127.0.0.1', () => console.log('ready'));
