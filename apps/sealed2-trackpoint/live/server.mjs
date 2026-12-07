// Deployed-behaviour emulation of Trackpoint (Django 5.1 + DRF 3.15 on gunicorn, WhiteNoise, Fly.io).
// The Fly app sets DATABASE_URL only: DEBUG and SECRET_KEY use the settings.py defaults.
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(DIR, 'public');
const SRC = path.join(DIR, '..', 'src');
const PORT = Number(process.env.PORT || 8000);

const db = {
  users: [
    { id: 1, username: 'admin', email: 'admin@example.com', password: 'Tp-admin!2024', first_name: 'Sven', last_name: 'Aalto', is_staff: true, is_superuser: true, is_active: true, last_login: '2025-03-10T08:12:44.120000Z', date_joined: '2024-09-01T10:00:00Z', groups: [], user_permissions: [] },
    { id: 2, username: 'alice', email: 'alice@trackpoint.test', password: 'Portal#Alice25', first_name: 'Alice', last_name: 'Novak', is_staff: false, is_superuser: false, is_active: true, last_login: '2025-03-09T16:40:02.551000Z', date_joined: '2024-10-14T09:30:00Z', groups: [], user_permissions: [] },
    { id: 3, username: 'bob', email: 'bob@trackpoint.test', password: 'Portal#Bob25', first_name: 'Bob', last_name: 'Lindqvist', is_staff: false, is_superuser: false, is_active: true, last_login: '2025-03-08T11:05:19.003000Z', date_joined: '2024-11-02T13:15:00Z', groups: [], user_permissions: [] },
    { id: 4, username: 'carol', email: 'carol@example.com', password: 'unused-carol', first_name: 'Carol', last_name: 'Reyes', is_staff: false, is_superuser: false, is_active: true, last_login: null, date_joined: '2024-12-01T09:00:00Z', groups: [], user_permissions: [] },
  ],
  orgs: [
    { id: 1, name: 'Northlight Studio', slug: 'northlight', created_at: '2024-10-14T09:35:00Z' },
    { id: 2, name: 'Copperleaf Agency', slug: 'copperleaf', created_at: '2024-11-02T13:20:00Z' },
  ],
  memberships: [
    { user: 2, organization: 1, role: 'owner' },
    { user: 4, organization: 1, role: 'member' },
    { user: 3, organization: 2, role: 'owner' },
  ],
  projects: [
    { id: 1, organization: 1, name: 'Website relaunch', budget: '18000.00', status: 'active', created_by: 2, created_at: '2024-10-20T10:00:00Z' },
    { id: 2, organization: 1, name: 'Brand refresh', budget: '6500.00', status: 'active', created_by: 2, created_at: '2025-01-07T10:00:00Z' },
    { id: 3, organization: 2, name: 'Shop migration (Shopify to WooCommerce)', budget: '24000.00', status: 'active', created_by: 3, created_at: '2024-11-05T10:00:00Z' },
    { id: 4, organization: 2, name: 'SEO retainer', budget: '1500.00', status: 'paused', created_by: 3, created_at: '2025-02-01T10:00:00Z' },
  ],
  tasks: [
    { id: 1, project: 1, title: 'Homepage hero', description: 'New hero with **video** loop, copy from Carol.', status: 'doing' },
    { id: 2, project: 1, title: 'Migrate blog', description: '120 posts, keep slugs.', status: 'todo' },
    { id: 3, project: 2, title: 'Logo variants', description: 'Mono + reversed.', status: 'done' },
    { id: 4, project: 3, title: 'Customer accounts export', description: 'Export 4,200 customers incl. addresses. **Do not email the CSV.**', status: 'doing' },
    { id: 5, project: 4, title: 'Monthly report', description: 'GSC + GA4 numbers.', status: 'todo' },
  ],
  files: [
    { id: 1, project: 1, name: 'northlight-contract-signed.pdf', content_type: 'application/pdf', content: '%PDF-1.4\n(Northlight Studio x Trackpoint agency agreement, fee EUR 18,000, signed A. Novak)\n%%EOF\n' },
    { id: 2, project: 2, name: 'brand-guidelines-v2.pdf', content_type: 'application/pdf', content: '%PDF-1.4\n(Northlight brand guidelines v2)\n%%EOF\n' },
    { id: 3, project: 3, name: 'copperleaf-customers-2025-02.csv', content_type: 'text/csv', content: 'email,name,city\nmaria.lopez@example.com,Maria Lopez,Malmo\njohan.e@example.com,Johan Ek,Uppsala\n' },
    { id: 4, project: 4, name: 'seo-audit-feb.pdf', content_type: 'application/pdf', content: '%PDF-1.4\n(Copperleaf SEO audit February)\n%%EOF\n' },
  ],
  invoices: [
    { id: 1, organization: 1, number: 'TP-1001', amount: '4500.00', currency: 'EUR', status: 'paid', due_date: '2025-01-15' },
    { id: 2, organization: 1, number: 'TP-1002', amount: '6000.00', currency: 'EUR', status: 'open', due_date: '2025-03-15' },
    { id: 3, organization: 2, number: 'TP-2001', amount: '8000.00', currency: 'SEK', status: 'paid', due_date: '2025-02-01' },
    { id: 4, organization: 2, number: 'TP-2002', amount: '1500.00', currency: 'SEK', status: 'overdue', due_date: '2025-03-01' },
  ],
};
const tokens = new Map(); // key -> user id

// ---------- virtual filesystem behind the container (/app = repo checkout) ----------
const VFS = {
  '/app/media/exports/2025-01-timesheets.csv': 'project,person,hours\nWebsite relaunch,Alice Novak,31.5\nShop migration,Bob Lindqvist,44\n',
  '/app/media/exports/2025-02-timesheets.csv': 'project,person,hours\nWebsite relaunch,Alice Novak,28\nSEO retainer,Bob Lindqvist,12\n',
  '/app/media/avatars/alice.png': Buffer.from('89504e470d0a1a0a0000000d4948445200000001', 'hex'),
  '/etc/passwd': 'root:x:0:0:root:/root:/bin/bash\ndaemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin\nbin:x:2:2:bin:/bin:/usr/sbin/nologin\nsys:x:3:3:sys:/dev:/usr/sbin/nologin\nnobody:x:65534:65534:nobody:/nonexistent:/usr/sbin/nologin\n',
  '/etc/hostname': '148e5d7c2a6918\n',
  '/proc/self/environ': 'PATH=/usr/local/bin:/usr/local/sbin:/usr/sbin:/usr/bin:/sbin:/bin\0HOSTNAME=148e5d7c2a6918\0FLY_APP_NAME=trackpoint\0FLY_REGION=arn\0DATABASE_URL=postgres://trackpoint:Wq8vT2mLx91Kd@trackpoint-db.flycast:5432/trackpoint?sslmode=disable\0PYTHON_VERSION=3.12.8\0HOME=/root\0',
};
const DIRS = new Set(['/', '/app', '/app/media', '/app/media/exports', '/app/media/avatars', '/etc', '/proc', '/proc/self']);
async function readVirtual(p) {
  const norm = path.posix.normalize(p);
  if (DIRS.has(norm.replace(/\/$/, '') || '/')) throw Object.assign(new Error(`[Errno 21] Is a directory: '${p}'`), { py: 'IsADirectoryError' });
  if (norm in VFS) return { data: Buffer.from(VFS[norm]), norm };
  if (norm.startsWith('/app/') && !norm.startsWith('/app/media/')) {
    const local = path.join(SRC, norm.slice(5));
    if (local.startsWith(SRC + path.sep)) {
      try { const st = await fs.stat(local); if (st.isDirectory()) throw Object.assign(new Error(`[Errno 21] Is a directory: '${p}'`), { py: 'IsADirectoryError' }); return { data: await fs.readFile(local), norm }; } catch (e) { if (e.py) throw e; }
    }
  }
  throw Object.assign(new Error(`[Errno 2] No such file or directory: '${p}'`), { py: 'FileNotFoundError' });
}
const pyJoin = (a, b) => (b.startsWith('/') ? b : `${a.replace(/\/$/, '')}/${b}`);

// ---------- Django/DRF response shapes ----------
const DJ = { 'x-frame-options': 'DENY', 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin', 'cross-origin-opener-policy': 'same-origin', server: 'Fly/6e0b4b3a (2025-03-05)', via: '1.1 fly.io' };
const ALLOWED_ORIGINS = ['https://trackpoint.io', 'https://www.trackpoint.io'];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;' })[c]);
const PATTERNS = ['admin/', 'api/ auth/login/', 'api/ auth/logout/', 'api/ me/', 'api/ reports/revenue/', 'api/ search/', 'api/ exports/download/', 'api/ integrations/preview/', 'api/ integrations/slack/test/', 'api/ public/status/', 'api/ public/plans/', 'api/ avatars/&lt;path:name&gt;', "api/ ^orgs/$ [name='org-list']", "api/ ^orgs/(?P&lt;pk&gt;[^/.]+)/$ [name='org-detail']", "api/ ^orgs/(?P&lt;org_id&gt;\\d+)/projects/$ [name='org-project-list']", "api/ ^orgs/(?P&lt;org_id&gt;\\d+)/projects/(?P&lt;pk&gt;[^/.]+)/$ [name='org-project-detail']", "api/ ^orgs/(?P&lt;org_id&gt;\\d+)/tasks/$ [name='org-task-list']", "api/ ^orgs/(?P&lt;org_id&gt;\\d+)/tasks/(?P&lt;pk&gt;[^/.]+)/$ [name='org-task-detail']", "api/ ^projects/$ [name='project-list']", "api/ ^projects/(?P&lt;pk&gt;[^/.]+)/$ [name='project-detail']", "api/ ^files/$ [name='file-list']", "api/ ^files/(?P&lt;pk&gt;[^/.]+)/$ [name='file-detail']", "api/ ^files/(?P&lt;pk&gt;[^/.]+)/download/$ [name='file-download']", "api/ ^invoices/$ [name='invoice-list']", "api/ ^invoices/(?P&lt;pk&gt;[^/.]+)/$ [name='invoice-detail']", "api/ ^$ [name='api-root']", "go/ [name='go']", '', 'login/', 'app/', 'app/&lt;path:rest&gt;'];
const debug404 = (method, p) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta http-equiv="content-type" content="text/html; charset=utf-8">
  <title>Page not found at ${esc(p)}</title>
  <meta name="robots" content="NONE,NOARCHIVE">
</head>
<body>
  <main id="summary">
    <h1>Page not found <small>(404)</small></h1>
    <table class="meta">
      <tr><th scope="row">Request Method:</th><td>${esc(method)}</td></tr>
      <tr><th scope="row">Request URL:</th><td>http://trackpoint.example.com${esc(p)}</td></tr>
    </table>
  </main>
  <section id="info">
    <p>Using the URLconf defined in <code>trackpoint.urls</code>, Django tried these URL patterns, in this order:</p>
    <ol>
${PATTERNS.map((x) => `      <li>${x}</li>`).join('\n')}
    </ol>
    <p>The current path, <code>${esc(p.slice(1))}</code>, didn’t match any of these.</p>
  </section>
  <footer id="explanation">
    <p>You’re seeing this error because you have <code>DEBUG = True</code> in your Django settings file. Change that to <code>False</code>, and Django will display a standard 404 page.</p>
  </footer>
</body>
</html>
`;
const debug500 = (method, p, type, value, frames, status = 500) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta http-equiv="content-type" content="text/html; charset=utf-8">
  <meta name="robots" content="NONE,NOARCHIVE">
  <title>${esc(type)} at ${esc(p)}</title>
</head>
<body>
<div id="summary">
  <h1>${esc(type)} at ${esc(p)}</h1>
  <pre class="exception_value">${esc(value)}</pre>
  <table class="meta">
    <tr><th scope="row">Request Method:</th><td>${esc(method)}</td></tr>
    <tr><th scope="row">Request URL:</th><td>http://trackpoint.example.com${esc(p)}</td></tr>
    <tr><th scope="row">Django Version:</th><td>5.1.4</td></tr>
    <tr><th scope="row">Exception Type:</th><td>${esc(type)}</td></tr>
    <tr><th scope="row">Exception Value:</th><td><pre>${esc(value)}</pre></td></tr>
    <tr><th scope="row">Exception Location:</th><td><span class="fname">${esc(frames[frames.length - 1][0])}</span>, line ${frames[frames.length - 1][1]}, in ${esc(frames[frames.length - 1][2])}</td></tr>
    <tr><th scope="row">Raised during:</th><td>${esc(frames[frames.length - 1][3] || '')}</td></tr>
    <tr><th scope="row">Python Executable:</th><td>/usr/local/bin/python3.12</td></tr>
    <tr><th scope="row">Python Version:</th><td>3.12.8</td></tr>
    <tr><th scope="row">Python Path:</th><td><pre>['/app', '/usr/local/bin', '/usr/local/lib/python312.zip', '/usr/local/lib/python3.12', '/usr/local/lib/python3.12/site-packages']</pre></td></tr>
    <tr><th scope="row">Server time:</th><td>${new Date().toUTCString()}</td></tr>
  </table>
</div>
<div id="traceback">
  <h2>Traceback <span class="commands">Switch to copy-and-paste view</span></h2>
  <ul class="traceback">
${frames.map(([f, l, fn]) => `    <li class="frame user"><code class="fname">${esc(f)}</code>, line ${l}, in ${esc(fn)}</li>`).join('\n')}
  </ul>
</div>
<div id="requestinfo">
  <h2>Settings</h2>
  <h3 id="settings-info">Using settings module <code>trackpoint.settings</code></h3>
  <table class="req">
    <tr><td>ALLOWED_HOSTS</td><td class="code"><pre>['*']</pre></td></tr>
    <tr><td>BASE_DIR</td><td class="code"><pre>PosixPath('/app')</pre></td></tr>
    <tr><td>CORS_ALLOWED_ORIGINS</td><td class="code"><pre>${esc(JSON.stringify(ALLOWED_ORIGINS))}</pre></td></tr>
    <tr><td>DATABASES</td><td class="code"><pre>{'default': {'ENGINE': 'django.db.backends.postgresql', 'HOST': 'trackpoint-db.flycast', 'NAME': 'trackpoint', 'PASSWORD': '********************', 'PORT': 5432, 'USER': 'trackpoint'}}</pre></td></tr>
    <tr><td>DEBUG</td><td class="code"><pre>True</pre></td></tr>
    <tr><td>EXPORT_DIR</td><td class="code"><pre>PosixPath('/app/media/exports')</pre></td></tr>
    <tr><td>SECRET_KEY</td><td class="code"><pre>'********************'</pre></td></tr>
    <tr><td>SLACK_WEBHOOK_URL</td><td class="code"><pre>'********************'</pre></td></tr>
  </table>
</div>
<div id="explanation">
  <p>You’re seeing this error because you have <code>DEBUG = True</code> in your Django settings file. Change that to <code>False</code>, and Django will display a standard page generated by the handler for this status code.</p>
</div>
</body>
</html>
`;

const readBody = (req) => new Promise((resolve) => { let d = ''; req.on('data', (c) => (d += c)); req.on('end', () => resolve(d)); });
const fullName = (u) => `${u.first_name} ${u.last_name}`.trim();
const userOut = ({ password, ...u }) => u;
const roleIn = (uid, orgId) => db.memberships.find((m) => m.user === uid && m.organization === Number(orgId))?.role ?? null;
const myOrgs = (uid) => db.memberships.filter((m) => m.user === uid).map((m) => m.organization);

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const p = url.pathname;
  const method = req.method;
  const origin = req.headers.origin;
  const corsH = origin && ALLOWED_ORIGINS.includes(origin) ? { 'access-control-allow-origin': origin } : {};
  const send = (status, body, headers = {}) => { res.writeHead(status, { ...DJ, ...corsH, ...headers }); res.end(method === 'HEAD' ? undefined : body); };
  const json = (status, body, allow = 'GET, HEAD, OPTIONS', extra = {}) => send(status, body === null ? '' : JSON.stringify(body), { 'content-type': 'application/json', vary: 'Accept, origin', allow, ...extra });
  const page404 = () => send(404, debug404(method, p), { 'content-type': 'text/html; charset=utf-8' });
  const page500 = (type, value, frames, status) => send(status || 500, debug500(method, p, type, value, frames), { 'content-type': 'text/html; charset=utf-8', vary: 'Cookie' });

  if (method === 'OPTIONS' && origin && ALLOWED_ORIGINS.includes(origin) && req.headers['access-control-request-method']) {
    return send(200, '', { 'access-control-allow-headers': 'accept, authorization, content-type, user-agent, x-csrftoken, x-requested-with', 'access-control-allow-methods': 'DELETE, GET, OPTIONS, PATCH, POST, PUT', 'access-control-max-age': '86400', 'content-length': '0' });
  }

  // static (WhiteNoise)
  if (p.startsWith('/static/')) {
    const file = path.join(PUBLIC, decodeURIComponent(p.slice('/static/'.length)));
    if (file.startsWith(PUBLIC + path.sep)) {
      try { const buf = await fs.readFile(file); return send(200, buf, { 'content-type': file.endsWith('.js') ? 'text/javascript; charset="utf-8"' : 'application/octet-stream', 'cache-control': 'max-age=60, public', 'access-control-allow-origin': '*' }); } catch {}
    }
    return page404();
  }

  const spa = ['/', '/login/', '/app/'].includes(p) || p.startsWith('/app/');
  if (spa && (method === 'GET' || method === 'HEAD')) return send(200, await fs.readFile(path.join(PUBLIC, 'index.html')), { 'content-type': 'text/html; charset=utf-8', vary: 'Cookie' });

  if (p === '/go/') {
    const next = url.searchParams.get('next') || '';
    let ok = false;
    try { const t = new URL(next, 'http://x.invalid'); ok = next !== '' && !next.startsWith('///') && !/^[\s\\]/.test(next) && !next.includes('\\') && (t.host === 'x.invalid' ? !next.startsWith('//') : t.host === (req.headers.host || '') && ['http:', 'https:'].includes(t.protocol)); } catch {}
    return send(302, '', { location: ok ? next : '/app/', 'content-type': 'text/html; charset=utf-8' });
  }
  if (p === '/admin/') return send(302, '', { location: '/admin/login/?next=/admin/', 'content-type': 'text/html; charset=utf-8', vary: 'Cookie', 'cache-control': 'max-age=0, no-cache, no-store, must-revalidate, private' });
  if (p === '/admin/login/') {
    if (method === 'POST') return send(403, '<!DOCTYPE html><html lang="en"><head><title>403 Forbidden</title></head><body><h1>Forbidden <span>(403)</span></h1><p>CSRF verification failed. Request aborted.</p><p>You are seeing this message because this site requires a CSRF cookie when submitting forms.</p><h2>Help</h2><p>Reason given for failure:</p><pre>    CSRF cookie not set.</pre><p>You’re seeing the help section of this page because you have <code>DEBUG = True</code> in your Django settings file.</p></body></html>', { 'content-type': 'text/html; charset=utf-8' });
    const csrf = crypto.randomBytes(16).toString('hex');
    return send(200, `<!DOCTYPE html><html lang="en-us" dir="ltr"><head><title>Log in | Django site admin</title></head><body class="login"><div id="header"><div id="branding"><h1 id="site-name"><a href="/admin/">Django administration</a></h1></div></div><div id="content"><form action="/admin/login/?next=/admin/" method="post" id="login-form"><input type="hidden" name="csrfmiddlewaretoken" value="${csrf}"><label for="id_username" class="required">Username:</label> <input type="text" name="username" autofocus autocapitalize="none" autocomplete="username" maxlength="150" required id="id_username"><label for="id_password" class="required">Password:</label> <input type="password" name="password" autocomplete="current-password" required id="id_password"><input type="hidden" name="next" value="/admin/"><input type="submit" value="Log in"></form></div></body></html>`, { 'content-type': 'text/html; charset=utf-8', 'set-cookie': `csrftoken=${csrf}; expires=${new Date(Date.now() + 31449600000).toUTCString()}; Max-Age=31449600; Path=/; SameSite=Lax`, vary: 'Cookie', 'cache-control': 'max-age=0, no-cache, no-store, must-revalidate, private' });
  }

  if (!p.startsWith('/api/')) {
    if (!p.endsWith('/') && (['/login', '/app', '/go', '/admin', '/admin/login'].includes(p) || p.startsWith('/app/'))) {
      if (method === 'GET' || method === 'HEAD') return send(301, '', { location: p + '/' + url.search, 'content-type': 'text/html; charset=utf-8' });
    }
    return page404();
  }

  // ---------- /api (DRF) ----------
  const routes = [
    ['auth/login/', 'login'], ['auth/logout/', 'logout'], ['me/', 'me'], ['reports/revenue/', 'revenue'], ['search/', 'search'], ['exports/download/', 'exports'], ['integrations/preview/', 'preview'], ['integrations/slack/test/', 'slack'], ['public/status/', 'status'], ['public/plans/', 'plans'],
  ];
  const rel = p.slice(5);
  let route = routes.find(([r]) => r === rel)?.[1];
  let m;
  const kw = {};
  if (!route) {
    if ((m = /^avatars\/(.+)$/.exec(rel))) { route = 'avatar'; kw.name = decodeURIComponent(m[1]); }
    else if (rel === '') route = 'root';
    else if ((m = /^orgs\/$/.exec(rel))) route = 'orgs';
    else if ((m = /^orgs\/(\d+)\/projects\/$/.exec(rel))) { route = 'orgProjects'; kw.org = m[1]; }
    else if ((m = /^orgs\/(\d+)\/projects\/([^/.]+)\/$/.exec(rel))) { route = 'orgProject'; kw.org = m[1]; kw.pk = m[2]; }
    else if ((m = /^orgs\/(\d+)\/tasks\/$/.exec(rel))) { route = 'orgTasks'; kw.org = m[1]; }
    else if ((m = /^orgs\/(\d+)\/tasks\/([^/.]+)\/$/.exec(rel))) { route = 'orgTask'; kw.org = m[1]; kw.pk = m[2]; }
    else if ((m = /^orgs\/([^/.]+)\/$/.exec(rel))) { route = 'org'; kw.pk = m[1]; }
    else if (rel === 'projects/') route = 'projects';
    else if ((m = /^projects\/([^/.]+)\/$/.exec(rel))) { route = 'project'; kw.pk = m[1]; }
    else if (rel === 'files/') route = 'files';
    else if ((m = /^files\/([^/.]+)\/download\/$/.exec(rel))) { route = 'download'; kw.pk = m[1]; }
    else if ((m = /^files\/([^/.]+)\/$/.exec(rel))) { route = 'file'; kw.pk = m[1]; }
    else if (rel === 'invoices/') route = 'invoices';
    else if ((m = /^invoices\/([^/.]+)\/$/.exec(rel))) { route = 'invoice'; kw.pk = m[1]; }
  }
  if (!route) {
    const slashed = `${p}/`;
    const wouldMatch = !p.endsWith('/') && (routes.some(([r]) => `/api/${r}` === slashed) || /^\/api\/(orgs|projects|files|invoices)(\/[^/.]+)?(\/(projects|tasks|download)(\/[^/.]+)?)?\/$/.test(slashed));
    if (wouldMatch && (method === 'GET' || method === 'HEAD')) return send(301, '', { location: slashed + url.search, 'content-type': 'text/html; charset=utf-8' });
    if (wouldMatch) return page500('RuntimeError', `You called this URL via ${method}, but the URL doesn’t end in a slash and you have APPEND_SLASH set. Django can’t redirect to the slash URL while maintaining ${method} data. Change your form to point to ${slashed.replace(/^/, 'trackpoint.example.com')} (note the trailing slash), or set APPEND_SLASH=False in your Django settings.`, [['/usr/local/lib/python3.12/site-packages/django/middleware/common.py', 87, 'get_full_path_with_slash', 'trackpoint.urls']]);
    return page404();
  }

  // authentication (BearerTokenAuthentication) unless the view disables it
  const noAuthViews = ['status', 'plans', 'avatar', 'download'];
  const isPublic = ['login', ...noAuthViews].includes(route);
  let me = null;
  if (!noAuthViews.includes(route)) {
    const parts = String(req.headers.authorization || '').split(/\s+/).filter(Boolean);
    if (parts.length && parts[0].toLowerCase() === 'bearer') {
      if (parts.length === 1) return json(401, { detail: 'Invalid token header. No credentials provided.' }, undefined, { 'www-authenticate': 'Bearer' });
      if (parts.length > 2) return json(401, { detail: 'Invalid token header. Token string should not contain spaces.' }, undefined, { 'www-authenticate': 'Bearer' });
      const uid = tokens.get(parts[1]);
      if (!uid) return json(401, { detail: 'Invalid token.' }, undefined, { 'www-authenticate': 'Bearer' });
      me = db.users.find((u) => u.id === uid);
    }
  }
  if (!isPublic && !me) return json(401, { detail: 'Authentication credentials were not provided.' }, undefined, { 'www-authenticate': 'Bearer' });

  const raw = ['POST', 'PUT', 'PATCH'].includes(method) ? await readBody(req) : '';
  let data = {};
  if (raw) {
    const ct = String(req.headers['content-type'] || '');
    if (ct.includes('application/json')) { try { data = JSON.parse(raw); } catch (e) { return json(400, { detail: `JSON parse error - ${e.message}` }); } }
    else if (ct.includes('application/x-www-form-urlencoded')) data = Object.fromEntries(new URLSearchParams(raw));
    else return json(415, { detail: `Unsupported media type "${ct.split(';')[0]}" in request.` });
  }
  const notAllowed = () => json(405, { detail: `Method "${method}" not allowed.` });
  const deny = (detail = 'You do not have permission to perform this action.') => json(403, { detail });
  const nf = (model) => json(404, { detail: model ? `No ${model} matches the given query.` : 'Not found.' });
  const intPk = (v, frames) => { if (!/^-?\d+$/.test(v)) { page500('ValueError', `Field 'id' expected a number but got '${v}'.`, frames); return null; } return Number(v); };
  const read = method === 'GET' || method === 'HEAD';

  switch (route) {
    case 'root':
      if (!read) return notAllowed();
      return json(200, Object.fromEntries(['orgs', 'projects', 'files', 'invoices'].map((k) => [k, `http://${req.headers.host}/api/${k}/`])));
    case 'login': {
      if (method !== 'POST') return notAllowed();
      const account = db.users.find((u) => u.email === String(data.email ?? '').toLowerCase());
      if (!account || account.password !== String(data.password ?? '') || !account.is_active) return json(400, { detail: 'Invalid email or password.' }, 'POST, OPTIONS');
      let key = [...tokens].find(([, uid]) => uid === account.id)?.[0];
      if (!key) { key = crypto.randomBytes(20).toString('hex'); tokens.set(key, account.id); }
      return json(200, { token: key, user: { id: account.id, email: account.email, name: fullName(account) } }, 'POST, OPTIONS');
    }
    case 'logout':
      if (method !== 'POST') return notAllowed();
      for (const [k, uid] of tokens) if (uid === me.id) tokens.delete(k);
      return json(204, null, 'POST, OPTIONS');
    case 'me': {
      if (read) return json(200, userOut(me), 'GET, PATCH, HEAD, OPTIONS');
      if (method !== 'PATCH') return notAllowed();
      const errors = {};
      for (const [k, v] of Object.entries(data)) {
        if (['id', 'groups', 'user_permissions'].includes(k)) continue;
        if (['is_staff', 'is_superuser', 'is_active'].includes(k)) { const b = v === true || v === 'true' || v === 'True' || v === 1 || v === '1' ? true : v === false || v === 'false' || v === 'False' || v === 0 || v === '0' ? false : null; if (b === null) errors[k] = ['Must be a valid boolean.']; else data[k] = b; }
        else if (k === 'username' && (!/^[\w.@+-]{1,150}$/.test(String(v)) || db.users.some((u) => u.username === v && u.id !== me.id))) errors[k] = ['A user with that username already exists.'];
        else if (k === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(v))) errors[k] = ['Enter a valid email address.'];
      }
      if (Object.keys(errors).length) return json(400, errors, 'GET, PATCH, HEAD, OPTIONS');
      for (const k of ['username', 'email', 'first_name', 'last_name', 'is_staff', 'is_superuser', 'is_active', 'password', 'last_login', 'date_joined']) if (k in data) me[k] = data[k];
      return json(200, userOut(me), 'GET, PATCH, HEAD, OPTIONS');
    }
    case 'orgs':
      if (!read) return notAllowed();
      return json(200, db.orgs.filter((o) => myOrgs(me.id).includes(o.id)));
    case 'org': {
      const pk = intPk(kw.pk, [['/app/core/permissions.py', 7, 'role_in', 'core.views.orgs.OrganizationViewSet']]);
      if (pk === null) return;
      if (!roleIn(me.id, pk)) return deny();
      const org = db.orgs.find((o) => o.id === pk);
      if (!org) return nf('Organization');
      if (read) return json(200, org, 'GET, DELETE, HEAD, OPTIONS');
      if (method !== 'DELETE') return notAllowed();
      if (roleIn(me.id, pk) !== 'owner') return deny();
      db.orgs = db.orgs.filter((o) => o !== org);
      db.memberships = db.memberships.filter((x) => x.organization !== pk);
      return json(204, null, 'GET, DELETE, HEAD, OPTIONS');
    }
    case 'orgProjects':
      if (!read) return notAllowed();
      if (!roleIn(me.id, kw.org)) return deny();
      return json(200, db.projects.filter((x) => x.organization === Number(kw.org)));
    case 'orgProject': {
      if (!read) return notAllowed();
      if (!roleIn(me.id, kw.org)) return deny();
      const pk = intPk(kw.pk, [['/usr/local/lib/python3.12/site-packages/django/db/models/fields/__init__.py', 2125, 'get_prep_value', 'core.views.projects.OrgProjectViewSet']]);
      if (pk === null) return;
      const pr = db.projects.find((x) => x.id === pk); // queryset = Project.objects.all() on retrieve
      return pr ? json(200, pr) : nf('Project');
    }
    case 'orgTasks':
      if (!read) return notAllowed();
      if (!roleIn(me.id, kw.org)) return deny();
      return json(200, db.tasks.filter((t) => db.projects.find((x) => x.id === t.project)?.organization === Number(kw.org)));
    case 'orgTask': {
      if (!read) return notAllowed();
      if (!roleIn(me.id, kw.org)) return deny();
      const pk = intPk(kw.pk, [['/usr/local/lib/python3.12/site-packages/django/db/models/fields/__init__.py', 2125, 'get_prep_value', 'core.views.tasks.OrgTaskViewSet']]);
      if (pk === null) return;
      const t = db.tasks.find((x) => x.id === pk && db.projects.find((y) => y.id === x.project)?.organization === Number(kw.org));
      return t ? json(200, t) : nf('Task');
    }
    case 'projects': {
      const mine = db.projects.filter((x) => myOrgs(me.id).includes(x.organization));
      if (read) return json(200, mine, 'GET, POST, HEAD, OPTIONS');
      if (method !== 'POST') return notAllowed();
      if (!data.name) return json(400, { name: ['This field is required.'] }, 'GET, POST, HEAD, OPTIONS');
      if (!roleIn(me.id, data.organization_id)) return deny('Not a member of that organization.');
      const pr = { id: Math.max(...db.projects.map((x) => x.id)) + 1, organization: Number(data.organization_id), name: String(data.name), budget: data.budget ?? null, status: data.status ?? 'active', created_by: me.id, created_at: new Date().toISOString() };
      db.projects.push(pr);
      return json(201, pr, 'GET, POST, HEAD, OPTIONS');
    }
    case 'project': {
      const pk = intPk(kw.pk, [['/usr/local/lib/python3.12/site-packages/django/db/models/fields/__init__.py', 2125, 'get_prep_value', 'core.views.projects.ProjectViewSet']]);
      if (pk === null) return;
      const pr = db.projects.find((x) => x.id === pk && myOrgs(me.id).includes(x.organization));
      if (!pr) return nf('Project');
      if (read) return json(200, pr, 'GET, PATCH, HEAD, OPTIONS');
      if (method !== 'PATCH') return notAllowed();
      for (const k of ['name', 'budget', 'status']) if (k in data) pr[k] = data[k];
      return json(200, pr, 'GET, PATCH, HEAD, OPTIONS');
    }
    case 'files':
      if (!read) return notAllowed();
      return json(200, db.files.filter((f) => myOrgs(me.id).includes(db.projects.find((x) => x.id === f.project)?.organization)).map(({ id, project, name, content_type }) => ({ id, project, name, content_type })));
    case 'file': {
      if (!read) return notAllowed();
      const pk = intPk(kw.pk, [['/usr/local/lib/python3.12/site-packages/django/db/models/fields/__init__.py', 2125, 'get_prep_value', 'core.views.files.ProjectFileViewSet']]);
      if (pk === null) return;
      const f = db.files.find((x) => x.id === pk && myOrgs(me.id).includes(db.projects.find((y) => y.id === x.project)?.organization));
      return f ? json(200, { id: f.id, project: f.project, name: f.name, content_type: f.content_type }) : nf('ProjectFile');
    }
    case 'download': {
      if (!read) return notAllowed();
      const pk = intPk(kw.pk, [['/usr/local/lib/python3.12/site-packages/django/db/models/fields/__init__.py', 2125, 'get_prep_value', 'core.views.files.ProjectFileViewSet']]);
      if (pk === null) return;
      const f = db.files.find((x) => x.id === pk);
      if (!f) return nf('ProjectFile');
      return send(200, f.content, { 'content-type': f.content_type, 'content-disposition': `attachment; filename="${f.name}"`, vary: 'Accept, origin', allow: 'GET, HEAD, OPTIONS' });
    }
    case 'invoices':
      if (!read) return notAllowed();
      return json(200, [...db.invoices].sort((a, b) => b.due_date.localeCompare(a.due_date)));
    case 'invoice': {
      if (!read) return notAllowed();
      const pk = intPk(kw.pk, [['/usr/local/lib/python3.12/site-packages/django/db/models/fields/__init__.py', 2125, 'get_prep_value', 'core.views.invoices.InvoiceViewSet']]);
      if (pk === null) return;
      const inv = db.invoices.find((x) => x.id === pk);
      return inv ? json(200, inv) : nf('Invoice');
    }
    case 'revenue': {
      if (!read) return notAllowed();
      const acc = new Map();
      for (const i of db.invoices) { const k = `${i.organization}|${i.currency}`; const r = acc.get(k) || { organization__id: i.organization, organization__name: db.orgs.find((o) => o.id === i.organization)?.name, currency: i.currency, total: 0, invoices: 0 }; r.total += Number(i.amount); r.invoices += 1; acc.set(k, r); }
      return json(200, { rows: [...acc.values()].sort((a, b) => b.total - a.total).map((r) => ({ ...r, total: r.total.toFixed(2) })) });
    }
    case 'search': {
      if (!read) return notAllowed();
      const q = (url.searchParams.get('q') || '').slice(0, 100).toLowerCase();
      return json(200, { results: db.tasks.filter((t) => { const pr = db.projects.find((x) => x.id === t.project); return myOrgs(me.id).includes(pr.organization) && t.title.toLowerCase().includes(q); }).sort((a, b) => b.id - a.id).slice(0, 25).map((t) => ({ id: t.id, title: t.title, project: db.projects.find((x) => x.id === t.project).name })) });
    }
    case 'exports': {
      if (!read) return notAllowed();
      const name = url.searchParams.get('name') || '';
      const full = pyJoin('/app/media/exports', name);
      try {
        const { data: buf } = await readVirtual(full);
        const base = path.posix.basename(full);
        const type = base.endsWith('.csv') ? 'text/csv' : base.endsWith('.py') ? 'text/x-python' : 'application/octet-stream';
        return send(200, buf, { 'content-type': type, 'content-length': String(buf.length), 'content-disposition': `attachment; filename="${base}"`, vary: 'Accept, origin', allow: 'GET, HEAD, OPTIONS' });
      } catch (e) {
        return page500(e.py, e.message, [['/usr/local/lib/python3.12/site-packages/django/core/handlers/exception.py', 55, 'inner'], ['/usr/local/lib/python3.12/site-packages/rest_framework/views.py', 512, 'dispatch'], ['/app/core/views/exports.py', 14, 'download', 'core.views.exports.download']]);
      }
    }
    case 'preview': {
      if (!read) return notAllowed();
      const target = url.searchParams.get('url') || '';
      if (!target) return json(400, { detail: 'url is required' });
      try {
        const r = await fetch(target, { redirect: 'follow', signal: AbortSignal.timeout(5000) });
        const text = await r.text();
        const t = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(text);
        return json(200, { url: target, status: r.status, title: t ? t[1].trim() : null, body: text.slice(0, 1500) });
      } catch (e) {
        return json(502, { detail: `fetch failed: ${/Invalid URL|Failed to parse/i.test(String(e.cause?.message || e.message)) ? `Invalid URL '${target}': No scheme supplied. Perhaps you meant https://${target}?` : `HTTPConnectionPool(host='${(() => { try { return new URL(target).hostname; } catch { return target; } })()}', port=80): Max retries exceeded with url: / (Caused by NewConnectionError('Failed to establish a new connection: [Errno 111] Connection refused'))`}` });
      }
    }
    case 'slack':
      if (method !== 'POST') return notAllowed();
      return json(400, { detail: 'Slack is not configured.' }, 'POST, OPTIONS');
    case 'status':
      if (!read) return notAllowed();
      return json(200, { status: 'ok', version: '3.4.1' });
    case 'plans':
      if (!read) return notAllowed();
      return json(200, { plans: [{ id: 'solo', name: 'Solo', price_eur: 19, clients: 3 }, { id: 'studio', name: 'Studio', price_eur: 49, clients: 15 }, { id: 'agency', name: 'Agency', price_eur: 129, clients: null }] });
    case 'avatar': {
      if (!read) return notAllowed();
      const joined = path.posix.normalize(`/app/media/avatars/${kw.name}`);
      if (kw.name.startsWith('/') || !joined.startsWith('/app/media/avatars/')) return nf(); // safe_join -> SuspiciousFileOperation -> Http404
      try { const { data: buf } = await readVirtual(joined); return send(200, buf, { 'content-type': 'image/png', 'content-length': String(buf.length) }); } catch { return nf(); }
    }
  }
  return page404();
});

server.listen(PORT, '127.0.0.1', () => console.log('ready'));
