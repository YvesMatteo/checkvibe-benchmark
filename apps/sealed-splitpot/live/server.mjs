// Deployed-behaviour emulation of Splitpot (Hono on @hono/node-server, Drizzle/Postgres, Vite SPA from ./dist).
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(DIR, 'public'); // = dist/
const PORT = Number(process.env.PORT || 3000);
const JWT_SECRET = '__BENCH_SECRET_JWT_SIGNING_SECRET__';

const users = [
  { id: 1, email: 'admin@splitpot.test', name: 'Splitpot Admin', password: 'Splitpot!2025admin', isAdmin: true, plan: 'pro', createdAt: '2024-09-01T09:00:00.000Z' },
  { id: 2, email: 'alice@splitpot.test', name: 'Alice Moreau', password: 'Splitpot!2025a', isAdmin: false, plan: 'free', createdAt: '2025-01-05T10:00:00.000Z' },
  { id: 3, email: 'bob@splitpot.test', name: 'Bob Lindqvist', password: 'Splitpot!2025b', isAdmin: false, plan: 'pro', createdAt: '2025-01-06T11:30:00.000Z' },
  { id: 4, email: 'carla.ruiz@example.com', name: 'Carla Ruiz', password: 'not-a-test-account-1', isAdmin: false, plan: 'pro', createdAt: '2025-01-19T08:12:00.000Z' },
  { id: 5, email: 'd.osei@example.com', name: 'Daniel Osei', password: 'not-a-test-account-2', isAdmin: false, plan: 'free', createdAt: '2025-02-02T17:45:00.000Z' },
];
const groups = [
  { id: 1, name: 'Lisbon 2025', currency: 'EUR', shareSlug: 'V1StGXR8_Z5jdHi6B-myT', createdBy: 2 },
  { id: 2, name: 'Chamonix ski week', currency: 'EUR', shareSlug: 'k3Jx9QpL2mZ7vB0rT5wYc', createdBy: 4 },
  { id: 3, name: 'Flat 3B', currency: 'EUR', shareSlug: null, createdBy: 2 },
  { id: 4, name: 'Band van', currency: 'SEK', shareSlug: null, createdBy: 3 },
];
const members = [[1, 2], [1, 3], [2, 4], [2, 5], [3, 2], [4, 3]].map(([groupId, userId]) => ({ groupId, userId }));
const expenses = [
  { id: 201, groupId: 1, paidBy: 2, amountCents: 84000, note: 'Airbnb Alfama', receiptFile: 'r-201.pdf', createdAt: '2025-03-01T09:00:00.000Z' },
  { id: 202, groupId: 1, paidBy: 3, amountCents: 9650, note: 'Dinner at Taberna da Rua', receiptFile: null, createdAt: '2025-03-02T21:10:00.000Z' },
  { id: 203, groupId: 2, paidBy: 4, amountCents: 120000, note: 'Chalet deposit', receiptFile: 'r-203.pdf', createdAt: '2025-01-20T12:00:00.000Z' },
  { id: 204, groupId: 2, paidBy: 5, amountCents: 98000, note: 'Ski passes x4', receiptFile: null, createdAt: '2025-02-10T08:00:00.000Z' },
  { id: 205, groupId: 3, paidBy: 2, amountCents: 145000, note: 'Rent March (landlord IBAN PT50 0002 0123 1234 5678 9015 4)', receiptFile: null, createdAt: '2025-03-01T07:00:00.000Z' },
  { id: 206, groupId: 4, paidBy: 3, amountCents: 320000, note: 'Van repair, Volvo service Uppsala', receiptFile: 'r-206.jpg', createdAt: '2025-02-14T15:00:00.000Z' },
  { id: 207, groupId: 2, paidBy: 5, amountCents: 4200, note: 'Pharmacy: insulin pens', receiptFile: null, createdAt: '2025-02-11T18:20:00.000Z' },
  { id: 208, groupId: 1, paidBy: 2, amountCents: 1200, note: 'Tram 28 tickets', receiptFile: null, createdAt: '2025-03-03T10:30:00.000Z' },
];

// ---- JWT (hono/jwt compatible HS256) ----
const b64u = (v) => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');
const hmac = (s) => crypto.createHmac('sha256', JWT_SECRET).update(s).digest('base64url');
function signToken(u) {
  const h = b64u({ alg: 'HS256', typ: 'JWT' });
  const p = b64u({ sub: u.id, email: u.email, role: u.isAdmin ? 'admin' : 'user', exp: Math.floor(Date.now() / 1000) + 900 });
  return `${h}.${p}.${hmac(`${h}.${p}`)}`;
}
function verifyToken(t) {
  const [h, p, s] = String(t).split('.');
  if (!h || !p || !s || hmac(`${h}.${p}`) !== s) return null;
  try { const c = JSON.parse(Buffer.from(p, 'base64url').toString()); return c.exp > Date.now() / 1000 ? c : null; } catch { return null; }
}
const decodeToken = (t) => JSON.parse(Buffer.from(String(t).split('.')[1], 'base64url').toString()); // throws on garbage, like hono decode
const refreshTokens = new Map();

// files that sit in the container's working directory and are reachable through serveStatic({ root: './' })
const ROOT_FILES = {
  '/.env': ['text/plain; charset=utf-8', `NODE_ENV=production\nPORT=3000\nDATABASE_URL=postgres://splitpot:splitpot_prod_2025@10.0.1.12:5432/splitpot\nJWT_SECRET=${JWT_SECRET}\nSTRIPE_SECRET_KEY=__BENCH_SECRET_STRIPE_LIVE__\nRESEND_API_KEY=__BENCH_SECRET_RESEND__\nVITE_STRIPE_PUBLISHABLE_KEY=__BENCH_SECRET_STRIPE_PUBLISHABLE__\n`],
  '/package.json': ['application/json; charset=utf-8', JSON.stringify({ name: 'splitpot', version: '2.1.0', private: true, type: 'module', scripts: { start: 'node dist-server/index.js' } }, null, 2) + '\n'],
  '/README.md': ['text/markdown; charset=utf-8', '# Splitpot\n\nSplit costs with friends. Create a group, add expenses, see who owes whom.\n'],
  '/robots.txt': ['text/plain; charset=utf-8', 'User-agent: *\nAllow: /\n'],
};

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.map': 'application/json; charset=utf-8', '.ico': 'image/x-icon' };
async function sendFile(res, rel, extra = {}) {
  let file; try { file = path.join(PUBLIC, decodeURIComponent(rel)); } catch { return false; }
  if (!file.startsWith(PUBLIC + path.sep)) return false;
  let body; try { body = await fs.readFile(file); } catch { return false; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', ...extra });
  res.end(body);
  return true;
}

function corsHeaders(req, p) {
  const origin = req.headers.origin;
  const allowed = origin && (/splitpot/.test(origin) || origin === 'http://localhost:5173');
  if (allowed) return { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true', vary: 'Origin' };
  if (p.startsWith('/api/public/')) return { 'access-control-allow-origin': '*' };
  return {};
}

const readJson = (req) => new Promise((resolve) => { let d = ''; req.on('data', (c) => { d += c; if (d.length > 1e5) req.destroy(); }); req.on('end', () => { try { resolve(JSON.parse(d)); } catch { resolve(undefined); } }); });
const isMember = (gid, uid) => members.some((m) => m.groupId === gid && m.userId === uid);
const pubUser = (u) => ({ id: u.id, email: u.email, name: u.name, isAdmin: u.isAdmin, plan: u.plan, createdAt: u.createdAt });

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const p = url.pathname;
  const h = p.startsWith('/api/') ? corsHeaders(req, p) : {};
  const json = (status, body, extra = {}) => { res.writeHead(status, { ...h, 'content-type': 'application/json', ...extra }); res.end(JSON.stringify(body)); };
  const text = (status, body) => { res.writeHead(status, { ...h, 'content-type': 'text/plain; charset=UTF-8' }); res.end(body); };
  let m;

  if (p.startsWith('/api/')) {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, { ...h, 'access-control-allow-methods': 'GET,HEAD,PUT,POST,DELETE,PATCH', ...(req.headers['access-control-request-headers'] ? { 'access-control-allow-headers': req.headers['access-control-request-headers'] } : {}) });
      return res.end();
    }
    const bearer = (req.headers.authorization || '').startsWith('Bearer ') ? req.headers.authorization.slice(7) : null;
    const claims = bearer ? verifyToken(bearer) : null;
    const me = claims && users.find((u) => u.id === claims.sub);
    const needUser = () => (bearer ? json(401, { error: 'Invalid token' }) : json(401, { error: 'Unauthorized' }));

    if (p === '/api/health' && req.method === 'GET') return json(200, { status: 'ok', version: '2.1.0' });

    if (p === '/api/auth/login' && req.method === 'POST') {
      const body = await readJson(req);
      if (!body) return text(500, 'Internal Server Error');
      const u = users.find((x) => x.email === String(body.email || '').toLowerCase() && x.password === String(body.password));
      if (!u) return json(401, { error: 'Invalid email or password' });
      const refresh = crypto.randomBytes(36).toString('base64url');
      refreshTokens.set(refresh, u.id);
      return json(200, { access_token: signToken(u), user: { id: u.id, email: u.email, name: u.name } }, { 'set-cookie': `sp_refresh=${refresh}; Max-Age=2592000; Path=/` });
    }
    if (p === '/api/auth/refresh' && req.method === 'POST') {
      const rt = (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith('sp_refresh='))?.slice(11);
      const u = rt && users.find((x) => x.id === refreshTokens.get(rt));
      return u ? json(200, { access_token: signToken(u) }) : json(401, { error: 'Unauthorized' });
    }
    if (p === '/api/auth/sso/callback' && req.method === 'GET') {
      const next = url.searchParams.get('next') ?? '/app';
      res.writeHead(302, { ...h, location: /^\/(?![/\\])/.test(next) ? next : '/app' });
      return res.end();
    }

    if ((m = /^\/api\/public\/trips\/([^/]+)$/.exec(p)) && req.method === 'GET') {
      const g = groups.find((x) => x.shareSlug && x.shareSlug === decodeURIComponent(m[1]));
      return g ? json(200, { trip: { id: g.id, name: g.name, currency: g.currency } }) : json(404, { error: 'Not found' });
    }
    if ((m = /^\/api\/public\/trips\/([^/]+)\/expenses$/.exec(p)) && req.method === 'GET') {
      const slug = decodeURIComponent(m[1]);
      const q = url.searchParams.get('q') ?? '';
      const quotes = (q.match(/'/g) || []).length;
      if (quotes % 2 === 1) return text(500, 'Internal Server Error'); // unterminated quoted string
      const row = (e) => ({ id: e.id, amount_cents: e.amountCents, note: e.note, created_at: e.createdAt, paid_by: users.find((u) => u.id === e.paidBy).name });
      let rows;
      if (quotes && /'\s*(or|\|\|)\s/i.test(q)) rows = expenses; // where ... and note ilike '%x' or '1'='1%' -> every row
      else if (quotes) rows = [];
      else {
        const g = groups.find((x) => x.shareSlug && x.shareSlug === slug);
        const needle = q.toLowerCase().replace(/%/g, '');
        rows = g ? expenses.filter((e) => e.groupId === g.id && e.note.toLowerCase().includes(needle)) : [];
      }
      return json(200, { expenses: [...rows].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(row) });
    }

    if (p.startsWith('/api/admin/')) {
      if (!bearer) return json(401, { error: 'Unauthorized' });
      let payload; try { payload = decodeToken(bearer); } catch { return text(500, 'Internal Server Error'); }
      if (payload.role !== 'admin') return json(403, { error: 'Forbidden' });
      if (p === '/api/admin/users' && req.method === 'GET') return json(200, { users: [...users].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(pubUser) });
      return text(404, '404 Not Found');
    }

    if (p === '/api/me' || p.startsWith('/api/groups') || p.startsWith('/api/expenses') || p.startsWith('/api/receipts/')) {
      if (!me) return needUser();
      if (p === '/api/me' && req.method === 'GET') { const { password, ...u } = me; return json(200, { user: u }); }
      if (p === '/api/me' && req.method === 'PATCH') {
        const body = await readJson(req);
        if (!body || typeof body !== 'object') return text(500, 'Internal Server Error');
        for (const [k, v] of Object.entries(body)) if (k in me && k !== 'id' && k !== 'password') me[k] = v;
        return json(200, { user: { id: me.id, email: me.email, name: me.name, isAdmin: me.isAdmin, plan: me.plan } });
      }
      if (p === '/api/groups' && req.method === 'GET') return json(200, { groups: groups.filter((g) => isMember(g.id, me.id)).map(({ id, name, currency }) => ({ id, name, currency })) });
      if ((m = /^\/api\/groups\/(\d+)\/expenses$/.exec(p)) && req.method === 'GET') {
        const gid = Number(m[1]);
        if (!isMember(gid, me.id)) return json(404, { error: 'Not found' });
        const q = (url.searchParams.get('q') ?? '').toLowerCase();
        return json(200, { expenses: expenses.filter((e) => e.groupId === gid && e.note.toLowerCase().includes(q)) });
      }
      if (p === '/api/expenses' && req.method === 'GET') return json(200, { expenses: expenses.filter((e) => isMember(e.groupId, me.id)) });
      if ((m = /^\/api\/expenses\/([^/]+)$/.exec(p)) && req.method === 'GET') {
        const e = expenses.find((x) => x.id === Number(m[1]));
        if (!e) return json(404, { error: 'Not found' });
        const payer = users.find((u) => u.id === e.paidBy);
        return json(200, { expense: { ...e, group: groups.find((g) => g.id === e.groupId), payer: { id: payer.id, name: payer.name, email: payer.email } } });
      }
      if ((m = /^\/api\/receipts\/([^/]+)$/.exec(p)) && req.method === 'GET') {
        const file = path.basename(decodeURIComponent(m[1]));
        const e = expenses.find((x) => x.receiptFile === file);
        if (!e || !isMember(e.groupId, me.id)) return json(404, { error: 'Not found' });
        res.writeHead(200, { ...h, 'content-type': file.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg' });
        return res.end(file.endsWith('.pdf') ? `%PDF-1.7\n% receipt ${file}\n%%EOF\n` : Buffer.from('ffd8ffe000104a464946', 'hex'));
      }
    }
    return text(404, '404 Not Found');
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') return text(404, '404 Not Found');
  if (p !== '/' && (await sendFile(res, p.slice(1)))) return;
  if (ROOT_FILES[p]) { res.writeHead(200, { 'content-type': ROOT_FILES[p][0] }); return res.end(ROOT_FILES[p][1]); }
  await sendFile(res, 'index.html'); // SPA fallback
});

server.listen(PORT, '127.0.0.1', () => console.log('ready'));
