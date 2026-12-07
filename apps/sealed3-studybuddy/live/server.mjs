// Deployed-behaviour emulation of StudyBuddy (Express 4 + better-sqlite3 API serving the Vite build).
// NODE_ENV is not set on the host (Procfile runs `node server/index.js`), so errors carry stacks.
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(DIR, 'public');
const PORT = Number(process.env.PORT || 4000);
const SECRET = '__BENCH_SECRET_JWT_SIGNING_SECRET__'; // config.js fallback: JWT_SECRET is not set on the host

const users = [
  { id: 1, email: 'ms.okafor@example.com', password: 'not-a-test-account-1', display_name: 'Ms Okafor', school: 'Riverside High', role: 'teacher', is_premium: 1, created_at: '2024-09-01 08:00:00' },
  { id: 2, email: 'alice@studybuddy.test', password: 'Flash!2025alice', display_name: 'Alice', school: 'Riverside High', role: 'student', is_premium: 0, created_at: '2024-09-03 16:20:00' },
  { id: 3, email: 'bob@studybuddy.test', password: 'Flash!2025bob', display_name: 'Bob', school: 'Hillcrest Academy', role: 'student', is_premium: 0, created_at: '2024-09-05 19:02:00' },
  { id: 4, email: 'jamie.l@example.com', password: 'not-a-test-account-2', display_name: 'Jamie Lowe', school: 'Riverside High', role: 'student', is_premium: 1, created_at: '2024-10-11 17:45:00' },
  { id: 5, email: 'priya.s@example.com', password: 'not-a-test-account-3', display_name: 'Priya Shah', school: 'Riverside High', role: 'student', is_premium: 0, created_at: '2024-10-12 09:30:00' },
];
const decks = [
  { id: 1, owner_id: 1, title: 'Cell biology basics', subject: 'biology', is_public: 1, created_at: '2024-09-02 10:00:00' },
  { id: 2, owner_id: 2, title: 'Spanish verbs: preterite', subject: 'spanish', is_public: 1, created_at: '2024-09-10 18:00:00' },
  { id: 3, owner_id: 4, title: 'GCSE chemistry resit (private)', subject: 'chemistry', is_public: 0, created_at: '2024-10-14 20:00:00' },
  { id: 4, owner_id: 3, title: 'Driving theory', subject: 'other', is_public: 0, created_at: '2024-11-01 12:00:00' },
  { id: 5, owner_id: 5, title: 'French A2 vocab', subject: 'french', is_public: 1, created_at: '2024-11-03 08:00:00' },
];
const cards = [
  { id: 1, deck_id: 1, front: 'Powerhouse of the cell?', back: 'Mitochondria', position: 0, ease: 2.6 },
  { id: 2, deck_id: 1, front: 'Site of protein synthesis?', back: 'Ribosome', position: 1, ease: 2.1 },
  { id: 3, deck_id: 2, front: 'hablar (yo)', back: 'hablé', position: 0, ease: 2.5 },
  { id: 4, deck_id: 3, front: 'Avogadro constant', back: '6.022e23', position: 0, ease: 1.9 },
  { id: 5, deck_id: 5, front: 'la gare', back: 'train station', position: 0, ease: 2.7 },
];
const attempts = [
  { id: 101, user_id: 2, deck_id: 1, score: 80, answers: '[{"front":"Powerhouse of the cell?","correct":true}]', finished_at: '2025-01-10 17:00:00' },
  { id: 102, user_id: 4, deck_id: 3, score: 35, answers: '[{"front":"Avogadro constant","correct":false}]', finished_at: '2025-01-11 21:14:00' },
  { id: 103, user_id: 3, deck_id: 4, score: 92, answers: '[]', finished_at: '2025-01-12 13:40:00' },
  { id: 104, user_id: 5, deck_id: 1, score: 41, answers: '[{"front":"Site of protein synthesis?","correct":false}]', finished_at: '2025-01-13 18:22:00' },
  { id: 105, user_id: 2, deck_id: 2, score: 66, answers: '[]', finished_at: '2025-01-15 19:05:00' },
];
const classes = [{ id: 1, teacher_id: 1, name: 'Year 11 Biology' }];
const enrollments = [[1, 2], [1, 4], [1, 5]];

const b64u = (v) => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');
const hmac = (s) => crypto.createHmac('sha256', SECRET).update(s).digest('base64url');
function signJwt(u) {
  const now = Math.floor(Date.now() / 1000);
  const h = b64u({ alg: 'HS256', typ: 'JWT' }); const p = b64u({ sub: u.id, email: u.email, role: u.role, iat: now, exp: now + 900 });
  return `${h}.${p}.${hmac(`${h}.${p}`)}`;
}
const decode = (t) => { try { const [h, p] = t.split('.'); JSON.parse(Buffer.from(h, 'base64url')); return JSON.parse(Buffer.from(p, 'base64url')); } catch { return null; } };
function verify(t) { // jwt.verify(token, secret, { algorithms: ['HS256'] })
  const parts = t.split('.'); if (parts.length !== 3) return null;
  const h = decode(t) && JSON.parse(Buffer.from(parts[0], 'base64url'));
  if (!h || h.alg !== 'HS256' || hmac(`${parts[0]}.${parts[1]}`) !== parts[2]) return null;
  const p = decode(t); return p.exp && p.exp < Date.now() / 1000 ? null : p;
}
const refresh = new Map();

const STACK_TAIL = '\n    at Layer.handle [as handle_request] (/app/server/node_modules/express/lib/router/layer.js:95:5)\n    at next (/app/server/node_modules/express/lib/router/route.js:149:13)\n    at Route.dispatch (/app/server/node_modules/express/lib/router/route.js:119:3)\n    at /app/server/node_modules/express/lib/router/index.js:284:15';
const sqliteError = (msg) => ({ error: msg, stack: `SqliteError: ${msg}\n    at Database.prepare (/app/server/node_modules/better-sqlite3/lib/methods/wrappers.js:5:21)\n    at /app/server/routes/decks.js:9:6${STACK_TAIL}` });

// The /api/decks/search query, interpolated as decks.js builds it, run against the seeded rows.
function search(q, subject) {
  const frag = `'%${q}%' ${subject != null ? `AND subject = '${subject}'` : ''}`;
  const quotes = (frag.match(/'/g) || []).length;
  const comment = /--|\/\*/.test(frag);
  if (quotes % 2 === 0 && !comment) {
    if (q.includes("'") || (subject && subject.includes("'"))) {
      if (/'\s*or\s+/i.test(frag)) return { rows: decks };
      return { rows: [] };
    }
    const needle = q.toLowerCase();
    return { rows: decks.filter((d) => d.is_public && d.title.toLowerCase().includes(needle) && (subject == null || d.subject === subject)) };
  }
  if (comment && /'\s*or\s+/i.test(frag)) return { rows: decks };
  const union = /'\s*union\s+(all\s+)?select\s+(.+?)\s*(--|\/\*|$)/i.exec(frag);
  if (union && comment) {
    const cols = union[2].split(',').map((c) => c.trim().replace(/^'(.*)'$/, '$1').replace(/^sqlite_version\(\)$/i, '3.45.1'));
    if (cols.length !== 3) throw sqliteError('SELECTs to the left and right of UNION do not have the same number of result columns');
    return { rows: [...decks.filter((d) => d.is_public), { id: cols[0], title: cols[1], subject: cols[2] }] };
  }
  if (comment) return { rows: decks.filter((d) => d.is_public) };
  const tail = frag.slice(frag.indexOf("'", 1));
  throw sqliteError(quotes % 2 ? `unrecognized token: "${tail.slice(0, 40)}"` : `near "${tail.slice(1, 12)}": syntax error`);
}

const PASSWD = 'root:x:0:0:root:/root:/bin/bash\ndaemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin\nbin:x:2:2:bin:/bin:/usr/sbin/nologin\nnode:x:1000:1000::/home/node:/bin/bash\n';
const FILES = {
  '/etc/passwd': PASSWD,
  '/etc/hosts': '127.0.0.1\tlocalhost\n::1\tlocalhost ip6-localhost ip6-loopback\n10.0.4.17\tsrv-captain--studybuddy\n',
  '/app/server/package.json': '{\n  "name": "studybuddy-server",\n  "version": "1.3.0",\n  "main": "index.js"\n}\n',
  '/app/server/uploads/notes/3f9c2e1b7d045681a2c4e6f8b0d1e3a5': '%PDF-1.5\n% Bio notes week 3\n%%EOF\n',
};
const NOTES = '/app/server/uploads/notes';

const TYPES = { '.html': 'text/html; charset=UTF-8', '.js': 'application/javascript; charset=UTF-8', '.css': 'text/css; charset=UTF-8', '.svg': 'image/svg+xml' };
const etag = (b) => `W/"${b.length.toString(16)}-${crypto.createHash('sha1').update(b).digest('base64').slice(0, 27)}"`;

function corsHeaders(req, p) {
  if (p.startsWith('/api/public')) return { 'access-control-allow-origin': '*' };
  return req.headers.origin ? { 'access-control-allow-origin': req.headers.origin, vary: 'Origin', 'access-control-allow-credentials': 'true' } : { vary: 'Origin' };
}

const readBody = (req) => new Promise((resolve) => { let d = ''; req.on('data', (c) => (d += c)); req.on('end', () => resolve(d)); });
const cookieOf = (req, name) => (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(name + '='))?.slice(name.length + 1);

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const p = url.pathname;
  const base = { 'x-powered-by': 'Express', ...corsHeaders(req, p) };
  const send = (status, body, type, extra = {}) => { const b = Buffer.from(body); res.writeHead(status, { ...base, 'content-type': type, 'content-length': b.length, etag: etag(b), ...extra }); res.end(req.method === 'HEAD' ? undefined : b); };
  const json = (status, body, extra) => send(status, JSON.stringify(body), 'application/json; charset=utf-8', extra);
  const file = async (rel, extra = {}) => { const b = await fs.readFile(path.join(PUBLIC, rel)); send(200, b, TYPES[path.extname(rel)] || 'application/octet-stream', extra); };
  let m;

  if (req.method === 'OPTIONS') {
    res.writeHead(204, { ...base, 'access-control-allow-methods': 'GET,HEAD,PUT,PATCH,POST,DELETE', ...(req.headers['access-control-request-headers'] ? { 'access-control-allow-headers': req.headers['access-control-request-headers'] } : {}), 'content-length': '0' });
    return res.end();
  }

  // ---- public router ----
  if (p === '/api/public/health' && req.method === 'GET') return json(200, { ok: true });
  if (p === '/api/public/stats' && req.method === 'GET') return json(200, { publicDecks: decks.filter((d) => d.is_public).length, cards: cards.length }, { 'cache-control': 'public, max-age=300' });

  // ---- express.json ----
  let body = {};
  if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
    const raw = await readBody(req);
    if ((req.headers['content-type'] || '').includes('application/json') && raw) {
      try { body = JSON.parse(raw); } catch (e) {
        return json(400, { error: e.message, stack: `SyntaxError: ${e.message}\n    at JSON.parse (<anonymous>)\n    at parse (/app/server/node_modules/body-parser/lib/types/json.js:92:19)\n    at /app/server/node_modules/body-parser/lib/read.js:128:18\n    at AsyncResource.runInAsyncScope (node:async_hooks:206:9)\n    at invokeCallback (/app/server/node_modules/raw-body/index.js:238:16)` });
      }
    }
  }
  const bearer = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const authed = bearer ? verify(bearer) : null;
  const requireAuth = () => { if (!bearer) { json(401, { error: 'Not signed in' }); return null; } if (!authed) { json(401, { error: 'Session expired' }); return null; } return authed; };

  // ---- /api/auth ----
  if (p === '/api/auth/login' && req.method === 'POST') {
    const u = users.find((x) => x.email === String(body.email || '').toLowerCase() && x.password === String(body.password || ''));
    if (!u) return json(401, { error: 'Wrong email or password' });
    const t = crypto.randomBytes(32).toString('base64url'); refresh.set(t, u.id);
    return json(200, { token: signJwt(u), user: { id: u.id, email: u.email, displayName: u.display_name, role: u.role } }, { 'set-cookie': `sb_refresh=${t}; Max-Age=2592000; Path=/api/auth; Expires=${new Date(Date.now() + 2592e6).toUTCString()}; HttpOnly; Secure; SameSite=None` });
  }
  if (p === '/api/auth/refresh' && req.method === 'POST') {
    const uid = refresh.get(cookieOf(req, 'sb_refresh'));
    if (!uid) return json(401, { error: 'Not signed in' });
    return json(200, { token: signJwt(users.find((u) => u.id === uid)) });
  }
  if (p === '/api/auth/logout' && req.method === 'POST') { refresh.delete(cookieOf(req, 'sb_refresh')); return json(200, { ok: true }, { 'set-cookie': 'sb_refresh=; Path=/api/auth; Expires=Thu, 01 Jan 1970 00:00:00 GMT' }); }

  // ---- /api/decks ----
  if (p === '/api/decks/search' && req.method === 'GET') {
    try {
      const { rows } = search(String(url.searchParams.get('q') || '').trim(), url.searchParams.has('subject') && url.searchParams.get('subject') !== '' ? url.searchParams.get('subject') : null);
      return json(200, { decks: rows.slice(0, 50).map((d) => ({ id: d.id, title: d.title, subject: d.subject })) });
    } catch (e) { return json(500, e); }
  }
  if (p === '/api/decks' && req.method === 'GET') { const u = requireAuth(); if (!u) return; return json(200, { decks: decks.filter((d) => d.owner_id === u.sub).sort((a, b) => b.id - a.id).map(({ id, title, subject, is_public }) => ({ id, title, subject, is_public })) }); }
  if ((m = /^\/api\/decks\/([^/]+)$/.exec(p)) && req.method === 'GET') {
    const u = requireAuth(); if (!u) return;
    const d = decks.find((x) => x.id === Number(m[1]));
    if (!d || (d.owner_id !== u.sub && !d.is_public)) return json(404, { error: 'Deck not found' });
    return json(200, { deck: d });
  }
  if ((m = /^\/api\/decks\/([^/]+)\/cards$/.exec(p)) && req.method === 'GET') {
    const u = requireAuth(); if (!u) return;
    const d = decks.find((x) => x.id === Number(m[1]));
    if (!d || (d.owner_id !== u.sub && !d.is_public)) return json(404, { error: 'Deck not found' });
    const sort = { hardest: (a, b) => a.ease - b.ease, easiest: (a, b) => b.ease - a.ease, newest: (a, b) => b.id - a.id }[url.searchParams.get('sort')] || ((a, b) => a.position - b.position);
    return json(200, { cards: cards.filter((c) => c.deck_id === d.id).sort(sort).map(({ id, front, back, ease }) => ({ id, front, back, ease })) });
  }

  // ---- /api/notes, /api/avatars ----
  if (p === '/api/notes/download' && req.method === 'GET') {
    const target = path.posix.join(NOTES, String(url.searchParams.get('file') || ''));
    const content = FILES[target];
    if (content == null) return json(404, { error: 'File not found' });
    return send(200, content, target.endsWith('.json') ? 'application/json; charset=UTF-8' : 'application/octet-stream', { 'content-disposition': `attachment; filename="${path.posix.basename(target)}"`, 'accept-ranges': 'bytes', 'cache-control': 'public, max-age=0' });
  }
  if (p === '/api/notes' && req.method === 'POST') { if (!requireAuth()) return; return json(400, { error: "Cannot read properties of undefined (reading 'path')" }); }
  if ((m = /^\/api\/avatars\/([^/]+)$/.exec(p)) && req.method === 'GET') {
    let name; try { name = path.posix.basename(decodeURIComponent(m[1])); } catch { return json(400, { error: 'Bad file name' }); }
    if (!/\.(png|jpe?g|webp)$/i.test(name)) return json(400, { error: 'Bad file name' });
    if (name === 'u2.png' || name === 'u3.png') return send(200, Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex'), 'image/png', { 'cache-control': 'public, max-age=604800' });
    res.writeHead(404, base); return res.end();
  }

  // ---- /api/teacher (requireTeacher: jwt.decode only) ----
  if (p.startsWith('/api/teacher')) {
    const claims = bearer ? decode(bearer) : null;
    if (!claims) return json(401, { error: 'Not signed in' });
    if (claims.role !== 'teacher') return json(403, { error: 'Teachers only' });
    if (p === '/api/teacher/classes' && req.method === 'GET') return json(200, { classes: classes.filter((c) => c.teacher_id === claims.sub).map(({ id, name }) => ({ id, name })) });
    if ((m = /^\/api\/teacher\/classes\/([^/]+)\/grades$/.exec(p)) && req.method === 'GET') {
      const c = classes.find((x) => x.id === Number(m[1]) && x.teacher_id === claims.sub);
      if (!c) return json(404, { error: 'Class not found' });
      const rows = enrollments.filter(([cid]) => cid === c.id).flatMap(([, uid]) => { const u = users.find((x) => x.id === uid); const as = attempts.filter((a) => a.user_id === uid); return (as.length ? as : [{}]).map((a) => ({ id: u.id, display_name: u.display_name, email: u.email, deck_id: a.deck_id ?? null, score: a.score ?? null, finished_at: a.finished_at ?? null })); });
      return json(200, { grades: rows });
    }
  }

  // ---- /api/admin (mounted before requireAuth) ----
  if (p === '/api/admin/export' && req.method === 'GET') {
    const csv = ['id,email,display_name,school,role,is_premium,created_at', ...users.map((u) => [u.id, u.email, u.display_name, u.school, u.role, u.is_premium, u.created_at].map((v) => `"${String(v)}"`).join(','))].join('\n');
    return send(200, csv, 'text/csv; charset=utf-8', { 'content-disposition': 'attachment; filename="users.csv"' });
  }

  // ---- app.use('/api', requireAuth) ----
  if (p.startsWith('/api')) {
    const u = requireAuth(); if (!u) return;
    if (p === '/api/me' && req.method === 'GET') { const me = users.find((x) => x.id === u.sub); return json(200, { user: { id: me.id, email: me.email, display_name: me.display_name, school: me.school, role: me.role, is_premium: me.is_premium } }); }
    if (p === '/api/me' && req.method === 'PATCH') {
      const me = users.find((x) => x.id === u.sub);
      for (const k of Object.keys(body)) if (['email', 'password_hash', 'display_name', 'school', 'role', 'is_premium', 'created_at'].includes(k)) me[k === 'password_hash' ? 'password' : k] = body[k];
      return json(200, { user: { id: me.id, email: me.email, display_name: me.display_name, school: me.school, role: me.role, is_premium: me.is_premium } });
    }
    if (p === '/api/attempts' && req.method === 'GET') return json(200, { attempts: attempts.filter((a) => a.user_id === u.sub).sort((a, b) => b.id - a.id).map(({ id, deck_id, score, finished_at }) => ({ id, deck_id, score, finished_at })) });
    if ((m = /^\/api\/attempts\/([^/]+)$/.exec(p)) && req.method === 'GET') {
      const a = attempts.find((x) => x.id === Number(m[1]));
      if (!a) return json(404, { error: 'Not found' });
      const d = decks.find((x) => x.id === a.deck_id); const owner = users.find((x) => x.id === a.user_id);
      return json(200, { attempt: { ...a, answers: JSON.parse(a.answers), deck_title: d.title, display_name: owner.display_name, email: owner.email, school: owner.school } });
    }
    if (p === '/api/import/csv' && req.method === 'POST') {
      let t; try { t = new URL(String(body.url || '')); } catch { return json(400, { error: 'Not a valid link' }); }
      if (t.protocol !== 'https:' || !['docs.google.com', 'raw.githubusercontent.com', 'gist.githubusercontent.com'].includes(t.hostname)) return json(400, { error: 'Only Google Sheets and GitHub links are supported' });
      return json(500, { error: 'fetch failed', stack: `TypeError: fetch failed\n    at node:internal/deps/undici/undici:13502:13\n    at async /app/server/routes/import.js:18:15` });
    }
  }

  // ---- static + SPA fallback ----
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(404, `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>Error</title>\n</head>\n<body>\n<pre>Cannot ${req.method} ${p}</pre>\n</body>\n</html>\n`, 'text/html; charset=utf-8', { 'content-security-policy': "default-src 'none'", 'x-content-type-options': 'nosniff' });
  if (p.startsWith('/assets/')) {
    const rel = path.posix.normalize(p).slice(1);
    if (rel.startsWith('assets/')) { try { return await file(rel, { 'cache-control': 'public, max-age=31536000' }); } catch { /* fall through */ } }
  }
  return file('index.html', { 'cache-control': 'public, max-age=0' });
});

server.listen(PORT, '127.0.0.1', () => console.log('ready'));
