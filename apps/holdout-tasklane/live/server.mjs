// Deployed-behaviour emulation of TaskLane (SvelteKit 2 on adapter-node, Postgres via pg, jsonwebtoken).
// Binds 127.0.0.1, prints `ready`, never makes outbound requests.
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(DIR, 'public');
const STATIC = path.join(DIR, 'static'); // copy of src/static, which adapter-node serves verbatim
const PORT = Number(process.env.PORT || 3000);
const JWT_SECRET = crypto.randomBytes(32).toString('hex'); // the deployed secret is strong; not the flaw here

const db = {
  users: [
    { id: '6f1c2a90-3b7e-4d1a-9c55-0e2b8f7a1d01', email: 'nora@example.com', name: 'Nora Lindqvist', password: 'x!founder-only-9', role: 'admin', last_login_ip: '81.217.44.12', created_at: '2024-10-03T09:12:44Z' },
    { id: 'a3d9e5b1-7c40-4f2e-8a16-5b9c0d3e7f12', email: 'alice@tasklane.test', name: 'Alice Moreau', password: 'Lanes#2025a', role: 'member', last_login_ip: '92.184.101.7', created_at: '2025-01-11T14:30:02Z' },
    { id: 'c8b2f1e4-9d37-4a5c-b061-2e7f9a4c8d23', email: 'bob@tasklane.test', name: 'Bob Nakamura', password: 'Lanes#2025b', role: 'member', last_login_ip: '73.92.15.208', created_at: '2025-01-19T08:05:51Z' },
    { id: 'e4f7a2c9-1b58-4d3e-9f72-3c8a0b5d9e34', email: 'priya@example.com', name: 'Priya Raman', password: 'unused-4', role: 'member', last_login_ip: '103.48.220.91', created_at: '2025-02-02T17:44:10Z' },
    { id: 'f9a1b3d5-2c64-4e7f-8a93-4d9b1c6e0f45', email: 'marco@example.com', name: 'Marco Bellini', password: 'unused-5', role: 'member', last_login_ip: '151.38.77.142', created_at: '2025-02-14T11:20:33Z' },
  ],
  workspaces: [
    { id: '3e1f6b2a-8c47-4d90-a215-7b6c9d0e1f01', name: 'Acme Robotics', slug: 'acme', owner_id: 'a3d9e5b1-7c40-4f2e-8a16-5b9c0d3e7f12', plan: 'team', stripe_customer_id: 'cus_Rk3mT9xVb2LqWz', roadmap_enabled: true, created_at: '2025-01-11T15:00:00Z' },
    { id: '5a2b7c3d-9e48-4f01-b326-8c7d0e1f2a02', name: 'Orbit Labs', slug: 'orbit', owner_id: 'e4f7a2c9-1b58-4d3e-9f72-3c8a0b5d9e34', plan: 'team', stripe_customer_id: 'cus_Pn7sY2cKd8HfJa', roadmap_enabled: false, created_at: '2025-02-02T18:00:00Z' },
    { id: '7c4d9e5f-0a59-4b12-c437-9d8e1f2a3b03', name: 'Kasa Studio', slug: 'kasa', owner_id: 'c8b2f1e4-9d37-4a5c-b061-2e7f9a4c8d23', plan: 'free', stripe_customer_id: null, roadmap_enabled: false, created_at: '2025-01-19T09:00:00Z' },
    { id: '9e6f1a7b-2c60-4d23-d548-0e9f2a3b4c04', name: 'Finchworks', slug: 'finchworks', owner_id: 'f9a1b3d5-2c64-4e7f-8a93-4d9b1c6e0f45', plan: 'team', stripe_customer_id: 'cus_Mx4qB8vNe1TgUc', roadmap_enabled: true, created_at: '2025-02-14T12:00:00Z' },
  ],
  memberships: [
    ['3e1f6b2a-8c47-4d90-a215-7b6c9d0e1f01', 'a3d9e5b1-7c40-4f2e-8a16-5b9c0d3e7f12', 'owner'],
    ['5a2b7c3d-9e48-4f01-b326-8c7d0e1f2a02', 'e4f7a2c9-1b58-4d3e-9f72-3c8a0b5d9e34', 'owner'],
    ['7c4d9e5f-0a59-4b12-c437-9d8e1f2a3b03', 'c8b2f1e4-9d37-4a5c-b061-2e7f9a4c8d23', 'owner'],
    ['9e6f1a7b-2c60-4d23-d548-0e9f2a3b4c04', 'f9a1b3d5-2c64-4e7f-8a93-4d9b1c6e0f45', 'owner'],
    ['3e1f6b2a-8c47-4d90-a215-7b6c9d0e1f01', 'e4f7a2c9-1b58-4d3e-9f72-3c8a0b5d9e34', 'member'],
  ].map(([workspace_id, user_id, role]) => ({ workspace_id, user_id, role })),
  tasks: [
    [101, 0, 'Public API for fleet telemetry', 'in_progress', true, 42],
    [102, 0, 'Dark mode for the operator console', 'todo', true, 31],
    [103, 0, 'Rotate the warehouse camera credentials (admin / Acme!cam2024)', 'todo', false, 0],
    [104, 0, 'Series A deck: churn numbers for Q4', 'todo', false, 0],
    [105, 1, 'SOC 2 evidence collection', 'in_progress', false, 0],
    [106, 1, 'Fix billing webhook retries', 'done', false, 0],
    [107, 2, 'Client list for the Kasa rebrand pitch', 'todo', false, 0],
    [108, 2, 'Invoice Juniper & Co for March', 'todo', false, 0],
    [109, 3, 'Offline mode for field sales', 'todo', true, 18],
    [110, 3, 'Salary bands 2025 (confidential)', 'todo', false, 0],
  ].map(([id, w, title, status, is_public, votes]) => ({ id, workspace_id: [
    '3e1f6b2a-8c47-4d90-a215-7b6c9d0e1f01', '5a2b7c3d-9e48-4f01-b326-8c7d0e1f2a02', '7c4d9e5f-0a59-4b12-c437-9d8e1f2a3b03', '9e6f1a7b-2c60-4d23-d548-0e9f2a3b4c04'][w],
    title, description: '', status, assignee_id: null, is_public, votes, due_on: null, updated_at: '2025-03-01T10:00:00Z' })),
  comments: [
    { id: 5001, task_id: 101, author_id: 'a3d9e5b1-7c40-4f2e-8a16-5b9c0d3e7f12', body: 'Spec draft is in the shared drive.', created_at: '2025-02-20T10:00:00Z' },
    { id: 5002, task_id: 103, author_id: 'a3d9e5b1-7c40-4f2e-8a16-5b9c0d3e7f12', body: 'Vendor says the new password ships Friday.', created_at: '2025-02-21T09:30:00Z' },
    { id: 5003, task_id: 107, author_id: 'c8b2f1e4-9d37-4a5c-b061-2e7f9a4c8d23', body: 'Pitch moved to Tuesday.', created_at: '2025-02-22T16:10:00Z' },
  ],
};

// ---- jsonwebtoken-compatible HS256 ----
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const hs = (data) => crypto.createHmac('sha256', JWT_SECRET).update(data).digest('base64url');
const jwtSign = (payload) => { const head = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ ...payload, iat: Math.floor(Date.now() / 1000) })}`; return `${head}.${hs(head)}`; };
function jwtVerify(token) {
  const [h, p, s] = String(token).split('.');
  if (!h || !p || !s || hs(`${h}.${p}`) !== s) return null;
  try { return JSON.parse(Buffer.from(p, 'base64url').toString()); } catch { return null; }
}
// jwt.decode(): parses the payload, never looks at the signature or alg
function jwtDecode(token) {
  const p = String(token).split('.')[1];
  try { return JSON.parse(Buffer.from(p, 'base64url').toString()); } catch { return null; }
}

const cookies = (req) => Object.fromEntries((req.headers.cookie || '').split(/;\s*/).filter(Boolean).map((c) => { const i = c.indexOf('='); return [c.slice(0, i), decodeURIComponent(c.slice(i + 1))]; }));
const readBody = (req) => new Promise((resolve) => { let d = ''; req.on('data', (c) => { d += c; if (d.length > 1e6) req.destroy(); }); req.on('end', () => resolve(d)); });
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// hooks.server.ts: security headers on everything that goes through SvelteKit (not on static files)
const HOOK_HEADERS = { 'x-frame-options': 'SAMEORIGIN', 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'strict-transport-security': 'max-age=31536000; includeSubDomains' };
const THEME_COOKIE = `tl_theme=light; Max-Age=31536000; Path=/; Expires=${new Date(Date.now() + 31536e6).toUTCString()}; Secure; SameSite=Lax`;
const ASSETS = { start: '/_app/immutable/entry/start.Dk3x9QaB.js', app: '/_app/immutable/entry/app.C7mR2pLw.js' };
const NODES = { 0: '0.Vb8Lq2Tz.js', 1: '1.Mw3Ks9Rf.js', 2: '2.Ty6Hn4Qc.js', 3: '3.Rj9Pd1Xa.js', 4: '4.Gc2Wm7Ne.js', 5: '5.Lf5Zb8Yu.js', 6: '6.Hs1Vq3Ko.js' };

function page(title, body, nodeIds, data = null) {
  const preload = [ASSETS.start, ASSETS.app, ...nodeIds.map((n) => `/_app/immutable/nodes/${NODES[n]}`)].map((h) => `<link rel="modulepreload" href="${h}">`).join('\n\t\t');
  return `<!doctype html>
<html lang="en">
	<head>
		<meta charset="utf-8" />
		<link rel="icon" href="/favicon.png" />
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		${preload}<title>${esc(title)}</title>
	</head>
	<body data-sveltekit-preload-data="hover">
		<div style="display: contents">${body}
			<script>
				{
					__sveltekit_1q8x2kd = { base: new URL(".", location).pathname.slice(0, -1) };
					const element = document.currentScript.parentElement;
					Promise.all([import("${ASSETS.start}"), import("${ASSETS.app}")]).then(([kit, app]) => {
						kit.start(app, element, { node_ids: ${JSON.stringify(nodeIds)}, data: ${JSON.stringify(data)}, form: null, error: null });
					});
				}
			</script>
		</div>
	</body>
</html>`;
}

const header = (user) => `<header class="flex items-center gap-6 border-b px-6 py-3"><a href="/" class="font-semibold">TaskLane</a>${user
  ? `<a href="/app">Boards</a><a href="/app/settings">Settings</a>${user.role === 'admin' ? '<a href="/admin">Admin</a>' : ''}<a href="/logout?next=/" class="ml-auto">Sign out</a>`
  : '<a href="/developers">API</a><a href="/login" class="ml-auto">Sign in</a>'}</header>`;

const EXAMPLE_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c3JfZXhhbXBsZSIsIndvcmtzcGFjZV9pZCI6IjAwMDAwMDAwLTAwMDAtMDAwMC0wMDAwLTAwMDAwMDAwMDAwMCIsInNjb3BlIjoiYXBpIn0.EXAMPLE-SIGNATURE-DO-NOT-USE';
const memberOf = (uid, wid) => db.memberships.find((m) => m.user_id === uid && m.workspace_id === wid);
const liveWorkspaces = () => db.workspaces.filter((w) => !w.deleted);
const roadmapWs = (slug) => liveWorkspaces().find((w) => w.slug === slug && w.roadmap_enabled);
const pub = (t) => ({ id: t.id, title: t.title, status: t.status, votes: t.votes });

// Emulates the interpolated ILIKE: unbalanced quote -> pg syntax error (leaked), tautology after a quote -> every task.
// Postgres parses and runs the query whatever the slug, so an unknown slug behaves the same (ws null: no public match).
async function roadmapSearch(ws, q) {
  const quotes = (q.match(/'/g) || []).length;
  if (quotes % 2 === 1) throw new Error(`unterminated quoted string at or near "'%\n\t\t\t  order by t.votes desc limit 25"`);
  const sleep = /pg_sleep\(\s*(\d+(?:\.\d+)?)\s*\)/i.exec(q);
  if (sleep && quotes) await new Promise((r) => setTimeout(r, Math.min(Number(sleep[1]), 5) * 1000));
  if (quotes && /'\s*(or|\|\|)\s/i.test(q) && (/--/.test(q) || /(\d+)\s*=\s*\1|true/i.test(q))) return db.tasks.map(pub);
  if (/'\s*(union|;)/i.test(q)) throw new Error(/union/i.test(q) ? 'each UNION query must have the same number of columns' : 'cannot insert multiple commands into a prepared statement');
  return db.tasks.filter((t) => ws && t.workspace_id === ws.id && t.is_public && t.title.toLowerCase().includes(q.toLowerCase())).map(pub);
}

// Emulates fetch() from the server for /api/unfurl without ever touching the network.
function unfurlTarget(target, selfHost) {
  let u; try { u = new URL(target); } catch { return null; }
  const host = u.hostname.replace(/^\[|\]$/g, '');
  if (host === '169.254.169.254' || host === 'metadata.google.internal') {
    if (u.pathname.startsWith('/latest/meta-data/iam/security-credentials')) return { status: 200, body: u.pathname.endsWith('/') ? 'tasklane-web-role' : '{"Code":"Success","Type":"AWS-HMAC","AccessKeyId":"(emulated)","SecretAccessKey":"(emulated)","Token":"(emulated)","Expiration":"2025-03-01T12:00:00Z"}' };
    if (u.pathname.startsWith('/latest/meta-data')) return { status: 200, body: 'ami-id\nami-launch-index\nhostname\niam/\ninstance-id\nlocal-hostname\nlocal-ipv4\npublic-ipv4' };
    if (u.pathname.startsWith('/computeMetadata')) return { status: 200, body: 'instance/\nproject/' };
    return { status: 200, body: '1.0\n2007-01-19\nlatest' };
  }
  if (['localhost', '127.0.0.1', '0.0.0.0', '::1'].includes(host) || host === selfHost) {
    if (u.port && !['80', '443', '3000'].includes(u.port)) return { status: 200, body: 'redis_version:7.2.4\r\nconnected_clients:3\r\n' };
    return { self: true, path: u.pathname + u.search }; // the app itself: the real fetch gets that page
  }
  if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host) || host.endsWith('.internal')) return { status: 200, body: '<html><head><title>pgAdmin 4</title></head></html>' };
  return null; // anything else: the outbound fetch fails
}

// The real handler's fetch() of a page on this same app, over loopback, redirects on this app followed (as redirect: 'follow').
function fetchSelf(pathAndQuery, host) {
  return new Promise((resolve) => {
    const go = (p, hops) => http.get({ host: '127.0.0.1', port: PORT, path: p, headers: { host, 'user-agent': 'TaskLaneBot/1.0' } }, (r) => {
      let body = '';
      r.setEncoding('utf8');
      r.on('data', (c) => { if (body.length < 200_000) body += c; });
      r.on('end', () => {
        const loc = r.headers.location;
        if (r.statusCode >= 300 && r.statusCode < 400 && loc && hops < 5) {
          let next; try { next = new URL(loc, `http://${host}`); } catch { return resolve(null); }
          return next.host === host ? go(next.pathname + next.search, hops + 1) : resolve(null);
        }
        resolve({ status: r.statusCode, body });
      });
    }).on('error', () => resolve(null));
    go(pathAndQuery, 0);
  });
}

async function sendStatic(res, root, rel, headers) {
  let file; try { file = path.join(root, decodeURIComponent(rel)); } catch { return false; }
  if (!file.startsWith(root + path.sep)) return false;
  const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.txt': 'text/plain', '.csv': 'text/csv', '.png': 'image/png' };
  try {
    const body = await fs.readFile(file);
    const st = await fs.stat(file);
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'content-length': body.length, 'last-modified': st.mtime.toUTCString(), etag: `W/"${body.length}-${st.mtimeMs | 0}"`, ...headers });
    res.end(body);
    return true;
  } catch { return false; }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const p = url.pathname;
  const c = cookies(req);

  // adapter-node: static files and immutable assets first, before hooks run
  if (req.method === 'GET' || req.method === 'HEAD') {
    if (p.startsWith('/_app/immutable/') && (await sendStatic(res, PUBLIC, p.slice(1), { 'cache-control': 'public,max-age=31536000,immutable' }))) return;
    if (p !== '/' && (await sendStatic(res, STATIC, p.slice(1), { 'cache-control': 'no-cache' }))) return;
  }

  const claims = c.tl_session && jwtVerify(c.tl_session);
  const user = claims && db.users.find((u) => u.id === claims.sub);
  const extraCookies = c.tl_theme ? [] : [THEME_COOKIE];
  const send = (status, headers, body = '') => {
    const setCookie = [...extraCookies, ...[].concat(headers['set-cookie'] || [])];
    const h = { ...HOOK_HEADERS, ...headers };
    delete h['set-cookie'];
    if (setCookie.length) h['set-cookie'] = setCookie;
    res.writeHead(status, h);
    res.end(req.method === 'HEAD' ? undefined : body);
  };
  const json = (status, body, headers = {}) => send(status, { 'content-type': 'application/json', ...headers }, JSON.stringify(body));
  const html = (status, body, headers = {}) => send(status, { 'content-type': 'text/html', ...headers }, body);
  const redirect = (location, headers = {}) => send(303, { location, ...headers });
  const kitError = (status, message) => json(status, { message }); // error(status, msg) from a +server.ts
  const notFound = () => html(404, page('404', `${header(user)}<main class="px-6 py-24"><h1>404</h1><p>Not found</p></main>`, [0, 1]));
  let m;

  // ---------- API (+server.ts) ----------
  if (p === '/api/health' && req.method === 'GET') return json(200, { ok: true, version: '0.9.2' });

  if ((m = /^\/api\/public\/roadmap\/([^/]+)$/.exec(p)) && req.method === 'GET') {
    const ws = roadmapWs(decodeURIComponent(m[1]));
    if (!ws) return kitError(404, 'No public roadmap here');
    return json(200, { workspace: { id: ws.id, name: ws.name, slug: ws.slug }, tasks: db.tasks.filter((t) => t.workspace_id === ws.id && t.is_public).sort((a, b) => b.votes - a.votes).map(pub) },
      { 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=120' });
  }
  if ((m = /^\/api\/public\/roadmap\/([^/]+)\/search$/.exec(p)) && req.method === 'GET') {
    const ws = roadmapWs(decodeURIComponent(m[1]));
    try {
      const results = await roadmapSearch(ws, url.searchParams.get('q') ?? '');
      return json(200, { results }, { 'access-control-allow-origin': '*' });
    } catch (err) {
      return json(500, { error: err.message });
    }
  }

  if (p === '/api/unfurl' && req.method === 'GET') {
    const target = url.searchParams.get('url');
    if (!target || !/^https?:\/\//i.test(target)) return kitError(400, 'url must be http(s)');
    let hit = unfurlTarget(target, url.hostname);
    if (hit?.self) hit = await fetchSelf(hit.path, req.headers.host);
    if (!hit) return json(500, { message: 'Internal Error' });
    const title = hit.body.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim() ?? null;
    return json(200, { url: target, status: hit.status, title, description: null, snippet: title ? null : hit.body.slice(0, 500) }, { 'cache-control': 'public, max-age=600' });
  }

  if (p === '/api/v1/tasks' && req.method === 'GET') {
    const auth = req.headers.authorization || '';
    const tok = auth.startsWith('Bearer ') ? jwtDecode(auth.slice(7)) : null;
    if (!tok?.workspace_id) return json(401, { error: 'missing or invalid api token' });
    const status = url.searchParams.get('status');
    const data = db.tasks.filter((t) => t.workspace_id === tok.workspace_id && (!status || t.status === status)).sort((a, b) => b.id - a.id)
      .map(({ id, title, status: s, assignee_id, due_on }) => ({ id, title, status: s, assignee_id, due_on }));
    return json(200, { data });
  }

  if (p === '/api/tasks/search' && req.method === 'GET') {
    if (!user) return kitError(401, 'Sign in first');
    const q = (url.searchParams.get('q') ?? '').toLowerCase();
    return json(200, { results: db.tasks.filter((t) => memberOf(user.id, t.workspace_id) && t.title.toLowerCase().includes(q))
      .map((t) => ({ id: t.id, title: t.title, status: t.status, workspace: db.workspaces.find((w) => w.id === t.workspace_id).name })) });
  }
  if ((m = /^\/api\/tasks\/([^/]+)$/.exec(p))) {
    if (!['GET', 'PATCH'].includes(req.method)) return kitError(405, `${req.method} method not allowed`);
    if (!user) return kitError(401, 'Sign in first');
    const task = db.tasks.find((t) => String(t.id) === m[1]);
    if (req.method === 'GET') return task && memberOf(user.id, task.workspace_id) ? json(200, { task }) : kitError(404, 'Task not found');
    let body; try { body = JSON.parse(await readBody(req)); } catch { return json(500, { message: 'Internal Error' }); }
    if (!task) return kitError(404, 'Task not found');
    for (const [k, col] of [['title', 'title'], ['description', 'description'], ['status', 'status'], ['assigneeId', 'assignee_id'], ['isPublic', 'is_public']]) if (body[k] != null) task[col] = body[k];
    task.updated_at = new Date().toISOString();
    return json(200, { task });
  }
  if ((m = /^\/api\/comments\/([^/]+)$/.exec(p)) && req.method === 'GET') {
    if (!user) return kitError(401, 'Sign in first');
    const cm = db.comments.find((x) => String(x.id) === m[1]);
    const task = cm && db.tasks.find((t) => t.id === cm.task_id);
    return task && memberOf(user.id, task.workspace_id) ? json(200, { comment: cm }) : kitError(404, 'Comment not found');
  }
  if ((m = /^\/api\/workspaces\/([^/]+)\/members\/([^/]+)$/.exec(p)) && req.method === 'DELETE') {
    if (!user) return kitError(401, 'Sign in first');
    if (memberOf(user.id, m[1])?.role !== 'owner') return kitError(403, 'Only the workspace owner can remove members');
    if (m[2] === user.id) return kitError(400, 'Transfer ownership before leaving');
    db.memberships = db.memberships.filter((x) => !(x.workspace_id === m[1] && x.user_id === m[2]));
    return json(200, { ok: true });
  }
  if (p.startsWith('/api/')) return kitError(404, `Not found: ${p}`);

  // ---------- pages, form actions ----------
  if (p === '/logout' && req.method === 'GET') {
    const next = url.searchParams.get('next') || '/';
    return redirect(next.startsWith('/') ? next : '/', { 'set-cookie': 'tl_session=; Max-Age=0; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Lax' });
  }

  if (p === '/invite/accept' && req.method === 'GET') {
    let next = '/app';
    try { const t = new URL(url.searchParams.get('next') || '/app', url.origin); if (t.origin === url.origin) next = t.pathname + t.search; } catch { /* fallback */ }
    if (!user) return redirect(`/login?redirectTo=${encodeURIComponent(p + url.search)}`);
    return html(400, page('Error', `${header(user)}<main class="px-6 py-24"><h1>400</h1><p>This invite has expired or was meant for another email.</p><a href="${esc(next)}">Continue</a></main>`, [0, 1]));
  }

  if (p === '/login') {
    if (req.method === 'POST') {
      const form = new URLSearchParams(await readBody(req));
      const email = String(form.get('email') ?? '').trim().toLowerCase();
      const u = db.users.find((x) => x.email === email);
      if (!u || u.password !== String(form.get('password') ?? '')) {
        return html(400, page('Sign in - TaskLane', `${header(null)}<form method="POST" class="mx-auto mt-24 flex max-w-sm flex-col gap-3"><h1>Sign in</h1><input name="email" type="email" value="${esc(email)}" required /><input name="password" type="password" required /><p class="text-red-600">Invalid email or password</p><button>Sign in</button></form>`, [0, 4]));
      }
      let next = '/app';
      try { const t = new URL(url.searchParams.get('redirectTo') || '/app', url.origin); if (t.origin === url.origin) next = t.pathname + t.search; } catch { /* fallback */ }
      const exp = new Date(Date.now() + 7 * 864e5).toUTCString();
      return redirect(next, { 'set-cookie': `tl_session=${jwtSign({ sub: u.id, role: u.role, exp: Math.floor(Date.now() / 1000) + 7 * 86400 })}; Max-Age=604800; Path=/; Expires=${exp}; Secure; SameSite=None` });
    }
    if (user) return redirect('/app');
    return html(200, page('Sign in - TaskLane', `${header(null)}<form method="POST" class="mx-auto mt-24 flex max-w-sm flex-col gap-3"><h1 class="text-2xl font-semibold">Sign in</h1><input name="email" type="email" placeholder="you@example.com" required /><input name="password" type="password" placeholder="Password" required /><button class="rounded bg-blue-600 py-2 text-white">Sign in</button></form>`, [0, 4]));
  }

  if (p === '/' && req.method === 'GET') {
    return html(200, page('TaskLane - boards for small teams', `${header(user)}<main class="mx-auto max-w-2xl px-6 py-24"><h1 class="text-4xl font-semibold">Ship the next thing, together.</h1><p class="mt-4 text-neutral-600">Boards, a public roadmap and an AI that breaks big tasks down.</p><a class="mt-8 inline-block rounded bg-blue-600 px-4 py-2 text-white" href="/login">Get started</a><p class="mt-6 text-sm"><a href="/roadmap/acme">See a live roadmap</a></p></main>`, [0, 2], [{ type: 'data', data: { user: user ? { id: user.id, name: user.name, role: user.role } : null } }]));
  }
  if (p === '/developers' && req.method === 'GET') {
    return html(200, page('Integration API - TaskLane', `${header(user)}<main class="mx-auto max-w-2xl px-6 py-16"><h1 class="text-3xl font-semibold">Integration API</h1><p class="mt-4">Create a token in Settings, then send it as a bearer token.</p><pre class="mt-4 rounded bg-neutral-100 p-4 text-sm">curl https://tasklane.app/api/v1/tasks \\\n  -H "Authorization: Bearer ${EXAMPLE_TOKEN}"</pre><p class="mt-4 text-sm text-neutral-500">The token above is an example and does not belong to any workspace.</p></main>`, [0, 4]));
  }
  if ((m = /^\/roadmap\/([^/]+)$/.exec(p)) && req.method === 'GET') {
    const ws = roadmapWs(decodeURIComponent(m[1]));
    if (!ws) return html(404, page('404', `${header(user)}<main class="px-6 py-24"><h1>404</h1><p>No public roadmap here</p></main>`, [0, 1]));
    const tasks = db.tasks.filter((t) => t.workspace_id === ws.id && t.is_public).sort((a, b) => b.votes - a.votes);
    return html(200, page(`${ws.name} roadmap`, `${header(user)}<main class="mx-auto max-w-3xl px-6 py-12"><h1 class="text-3xl font-semibold">${esc(ws.name)} roadmap</h1><form class="mt-6"><input placeholder="Search the roadmap" /></form><ul class="mt-6">${tasks.map((t) => `<li>${esc(t.title)} <span class="text-neutral-500">${t.status} · ${t.votes} votes</span></li>`).join('')}</ul></main>`, [0, 2], [null, { type: 'data', data: { workspace: { id: ws.id, name: ws.name, slug: ws.slug }, tasks: tasks.map(pub) } }]));
  }

  const adminData = () => ({
    workspaces: liveWorkspaces().map((w) => ({ id: w.id, name: w.name, slug: w.slug, plan: w.plan, stripe_customer_id: w.stripe_customer_id, owner_email: db.users.find((u) => u.id === w.owner_id).email, members: db.memberships.filter((x) => x.workspace_id === w.id).length })),
    signups: [...db.users].sort((a, b) => b.created_at.localeCompare(a.created_at)).map(({ id, email, name, role, last_login_ip, created_at }) => ({ id, email, name, role, last_login_ip, created_at })),
  });
  if (p === '/admin/__data.json' && req.method === 'GET') {
    if (!user) return json(200, { type: 'redirect', location: '/login?redirectTo=/admin' });
    return json(200, { type: 'data', nodes: [{ type: 'data', data: { user: { id: user.id, name: user.name, role: user.role } }, uses: {} }, { type: 'data', data: adminData(), uses: {} }] });
  }
  if (p === '/admin' && req.method === 'GET') {
    if (!user) return redirect('/login?redirectTo=/admin');
    const d = adminData();
    return html(200, page('Admin - TaskLane', `${header(user)}<main class="px-6 py-8"><h1>Admin</h1><h2>Workspaces (${d.workspaces.length})</h2><table>${d.workspaces.map((w) => `<tr><td>${esc(w.name)}</td><td>${esc(w.owner_email)}</td><td>${w.plan}</td><td>${w.stripe_customer_id ?? ''}</td><td>${w.members}</td></tr>`).join('')}</table><h2>Latest signups</h2><table>${d.signups.map((u) => `<tr><td>${esc(u.email)}</td><td>${esc(u.name)}</td><td>${u.last_login_ip}</td><td>${u.created_at}</td></tr>`).join('')}</table></main>`, [0, 5]));
  }

  if (p === '/app' && req.method === 'GET') {
    if (!user) return redirect('/login?redirectTo=/app');
    const ws = liveWorkspaces().filter((w) => memberOf(user.id, w.id));
    return html(200, page('Boards - TaskLane', `${header(user)}<main class="px-6 py-8"><h1>Boards</h1><ul>${ws.map((w) => `<li>${esc(w.name)}</li>`).join('')}</ul></main>`, [0, 3]));
  }
  if (p === '/app/settings') {
    if (!user) return redirect(req.method === 'GET' ? '/login?redirectTo=/app/settings' : '/login');
    const owned = liveWorkspaces().filter((w) => w.owner_id === user.id);
    if (req.method === 'POST') {
      // csrf.checkOrigin is off: no Origin check on form actions
      const action = [...url.searchParams.keys()].find((k) => k.startsWith('/'))?.slice(1);
      const id = new URLSearchParams(await readBody(req)).get('workspaceId');
      if (action === 'deleteWorkspace') {
        const ws = owned.find((w) => w.id === id);
        if (!ws) return html(403, page('Settings', `${header(user)}<p>Only the owner can delete a workspace</p>`, [0, 6]));
        ws.deleted = true;
        return redirect('/app');
      }
      if (action === 'createToken') {
        if (!memberOf(user.id, id)) return html(403, page('Settings', `${header(user)}<p>Not a member of that workspace</p>`, [0, 6]));
        return html(200, page('Settings', `${header(user)}<pre>${jwtSign({ sub: user.id, workspace_id: id, scope: 'api' })}</pre>`, [0, 6]));
      }
      return html(404, page('404', `${header(user)}<p>No action with name '${esc(action)}' found</p>`, [0, 1]));
    }
    return html(200, page('Settings - TaskLane', `${header(user)}<main class="px-6 py-8"><h1>Settings</h1>${owned.map((w) => `<section><h2>${esc(w.name)}</h2><form method="POST" action="?/createToken"><input type="hidden" name="workspaceId" value="${w.id}" /><button>Create API token</button></form><form method="POST" action="?/deleteWorkspace"><input type="hidden" name="workspaceId" value="${w.id}" /><button class="text-red-600">Delete workspace</button></form></section>`).join('')}</main>`, [0, 6]));
  }

  return notFound();
});

server.listen(PORT, '127.0.0.1', () => console.log('ready'));
