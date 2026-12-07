// Deployed-behaviour emulation of Invoicely (Next.js route handlers + Postgres via Prisma).
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(DIR, 'public');
const PORT = Number(process.env.PORT || 3000);
const SECRET = process.env.SESSION_SECRET || 'invoicely-dev-secret-change-me';
const COOKIE = 'inv_session';

const db = {
  users: [
    { id: 1, email: 'maya@example.com', name: 'Maya Brandt', password: 'x9!founder-only', role: 'admin', createdAt: '2024-11-02T08:00:00.000Z' },
    { id: 2, email: 'alice@invoicely.test', name: 'Alice Martin', password: 'Invoices#2025a', role: 'user', createdAt: '2025-01-14T10:21:00.000Z' },
    { id: 3, email: 'bob@invoicely.test', name: 'Bob Keller', password: 'Invoices#2025b', role: 'user', createdAt: '2025-01-20T16:02:00.000Z' },
    { id: 4, email: 'jordan@example.com', name: 'Jordan Reyes', password: 'unused-4', role: 'user', createdAt: '2025-02-03T12:44:00.000Z' },
    { id: 5, email: 'li.wei@example.com', name: 'Li Wei', password: 'unused-5', role: 'user', createdAt: '2025-02-19T09:15:00.000Z' },
  ],
  customers: [
    { id: 1, userId: 4, name: 'Brightline Freight GmbH', email: 'ap@example.com', phone: '+49 30 5557 1200', address: 'Hafenstraße 12, 20457 Hamburg', vatId: 'DE298114577' },
    { id: 2, userId: 2, name: 'Oakridge Dental', email: 'office@example.com', phone: '+1 503 555 0142', address: '410 NW 10th Ave, Portland OR', vatId: null },
    { id: 3, userId: 3, name: 'Kasa Coffee Roasters', email: 'hello@example.com', phone: '+44 20 7946 0321', address: '22 Shoreditch High St, London', vatId: 'GB412778390' },
    { id: 4, userId: 5, name: 'Helvetic Med AG', email: 'kreditoren@example.com', phone: '+41 44 555 81 90', address: 'Bahnhofstrasse 70, 8001 Zürich', vatId: 'CHE-114.398.211' },
    { id: 5, userId: 2, name: 'Juniper & Co', email: 'billing.juniper@example.com', phone: null, address: 'Carrer de Mallorca 220, Barcelona', vatId: 'ESB66119022' },
    { id: 6, userId: 3, name: 'Sam Patel', email: 'sam.patel@example.com', phone: '+44 7700 900461', address: '3 Elm Row, Edinburgh', vatId: null },
  ],
  invoices: [
    { id: 1001, number: 'INV-2025-001', userId: 4, customerId: 1, amountCents: 1240000, currency: 'EUR', status: 'paid', dueDate: '2025-02-28', sentAt: '2025-02-01T09:00:00.000Z', notes: 'Bank: DE89 3704 0044 0532 0130 00' },
    { id: 1002, number: 'INV-2025-002', userId: 5, customerId: 4, amountCents: 860000, currency: 'CHF', status: 'sent', dueDate: '2025-03-15', sentAt: '2025-02-20T11:00:00.000Z', notes: null },
    { id: 1003, number: 'INV-0007', userId: 2, customerId: 2, amountCents: 245000, currency: 'USD', status: 'draft', dueDate: '2025-04-01', sentAt: null, notes: null },
    { id: 1004, number: 'KK-14', userId: 3, customerId: 3, amountCents: 98000, currency: 'GBP', status: 'sent', dueDate: '2025-04-05', sentAt: '2025-03-06T08:30:00.000Z', notes: 'Thanks for the rush job!' },
    { id: 1005, number: 'INV-0008', userId: 2, customerId: 5, amountCents: 410000, currency: 'EUR', status: 'paid', dueDate: '2025-04-12', sentAt: '2025-03-12T10:00:00.000Z', notes: null },
    { id: 1006, number: 'KK-15', userId: 3, customerId: 6, amountCents: 35000, currency: 'GBP', status: 'draft', dueDate: '2025-04-30', sentAt: null, notes: null },
  ],
  estimates: [
    { id: '0b5e9c1a-7d24-4f3e-9a61-2c8f0d4b7e13', userId: 2, title: 'Website refresh', amountCents: 520000, createdAt: '2025-03-01T10:00:00.000Z' },
    { id: 'e7a2d4f6-1b3c-4e8a-b9d0-5f6c7a8e9b21', userId: 3, title: 'Packaging design', amountCents: 180000, createdAt: '2025-03-04T15:30:00.000Z' },
  ],
};

const sign = (p) => crypto.createHmac('sha256', SECRET).update(p).digest('base64url');
const createToken = (uid) => { const p = Buffer.from(JSON.stringify({ uid, iat: Date.now() })).toString('base64url'); return `${p}.${sign(p)}`; };
function session(req) {
  const raw = (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(COOKIE + '='));
  if (!raw) return null;
  const [p, s] = raw.slice(COOKIE.length + 1).split('.');
  if (!p || !s || sign(p) !== s) return null;
  try { return JSON.parse(Buffer.from(p, 'base64url').toString()); } catch { return null; }
}

const SECURITY = { 'x-frame-options': 'DENY', 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'strict-transport-security': 'max-age=63072000; includeSubDomains; preload' };
const BASE = { 'x-powered-by': 'Next.js', ...SECURITY };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=UTF-8', '.css': 'text/css; charset=UTF-8' };

function cors(req, p) {
  if (!p.startsWith('/api/') || p.startsWith('/api/public/')) return {};
  const origin = req.headers.origin;
  return origin ? { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true', vary: 'Origin' } : {};
}

const readJson = (req) => new Promise((resolve) => { let d = ''; req.on('data', (c) => (d += c)); req.on('end', () => { try { resolve(JSON.parse(d)); } catch (e) { resolve(e); } }); });

async function sendFile(res, rel, status, headers) {
  let file; try { file = path.join(PUBLIC, decodeURIComponent(rel)); } catch { return false; }
  if (!file.startsWith(PUBLIC + path.sep)) return false;
  try {
    const body = await fs.readFile(file);
    res.writeHead(status, { ...headers, 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(body);
    return true;
  } catch { return false; }
}

const customerOut = (c) => ({ ...c });
const invoiceOut = (i) => ({ ...i, customer: customerOut(db.customers.find((c) => c.id === i.customerId)) });

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const p = url.pathname;
  const h = { ...BASE, ...cors(req, p) };
  const json = (status, body, extra = {}) => { res.writeHead(status, { ...h, 'content-type': 'application/json', ...extra }); res.end(JSON.stringify(body)); };

  if (p.startsWith('/api/')) {
    if (req.method === 'OPTIONS' && !p.startsWith('/api/public/')) {
      res.writeHead(204, { ...BASE, 'access-control-allow-origin': req.headers.origin || '', 'access-control-allow-credentials': 'true', 'access-control-allow-methods': 'GET,POST,PUT,DELETE,OPTIONS', 'access-control-allow-headers': 'Content-Type', vary: 'Origin' });
      return res.end();
    }
    const s = session(req);
    const me = s && db.users.find((u) => u.id === s.uid);
    let m;

    if (p === '/api/health' && req.method === 'GET') return json(200, { status: 'ok', version: '1.8.3', uptime: Math.round(process.uptime()) });
    if (p === '/api/public/plans' && req.method === 'GET') return json(200, { plans: [
      { id: 'solo', name: 'Solo', priceMonthly: 9, currency: 'EUR', invoicesPerMonth: 20 },
      { id: 'studio', name: 'Studio', priceMonthly: 24, currency: 'EUR', invoicesPerMonth: 200 },
      { id: 'agency', name: 'Agency', priceMonthly: 59, currency: 'EUR', invoicesPerMonth: null },
    ] }, { 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=3600' });

    if (p === '/api/auth/login' && req.method === 'POST') {
      const body = await readJson(req);
      if (body instanceof Error) return json(400, { error: 'Bad request' });
      const user = db.users.find((u) => u.email === String(body.email || '').toLowerCase());
      if (!user) return json(404, { error: 'No account found for that email' });
      if (user.password !== String(body.password)) return json(401, { error: 'Incorrect password' });
      return json(200, { user: { id: user.id, email: user.email, name: user.name } }, { 'set-cookie': `${COOKIE}=${createToken(user.id)}; Path=/` });
    }
    if (p === '/api/auth/logout' && req.method === 'POST') return json(200, { ok: true }, { 'set-cookie': `${COOKIE}=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT` });

    if (p === '/api/admin/users' && req.method === 'GET') {
      return json(200, { users: [...db.users].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((u) => ({ id: u.id, email: u.email, name: u.name, role: u.role, createdAt: u.createdAt, _count: { invoices: db.invoices.filter((i) => i.userId === u.id).length } })) });
    }
    if ((m = /^\/api\/customers\/([^/]+)$/.exec(p)) && req.method === 'GET') {
      const c = db.customers.find((x) => x.id === Number(m[1]));
      return c ? json(200, { customer: customerOut(c) }) : json(404, { error: 'Customer not found' });
    }

    // everything below needs a session
    if (!me) return json(401, { error: 'Not signed in' });

    if (p === '/api/me' && req.method === 'GET') return json(200, { user: { id: me.id, email: me.email, name: me.name, role: me.role } });
    if (p === '/api/invoices' && req.method === 'GET') return json(200, { invoices: db.invoices.filter((i) => i.userId === me.id).sort((a, b) => b.id - a.id).map((i) => ({ ...i, customer: { name: db.customers.find((c) => c.id === i.customerId).name } })) });
    if (p === '/api/customers' && req.method === 'GET') return json(200, { customers: db.customers.filter((c) => c.userId === me.id).sort((a, b) => a.name.localeCompare(b.name)) });
    if (p === '/api/customers' && req.method === 'POST') {
      const body = await readJson(req);
      if (body instanceof Error) return json(400, { error: 'Bad request' });
      const c = { id: db.customers.length + 1, userId: me.id, name: String(body.name), email: String(body.email), phone: null, address: body.address ?? null, vatId: body.vatId ?? null };
      db.customers.push(c);
      return json(201, { customer: c });
    }
    if ((m = /^\/api\/invoices\/([^/]+)$/.exec(p)) && req.method === 'GET') {
      const inv = db.invoices.find((i) => i.id === Number(m[1]));
      return inv ? json(200, { invoice: invoiceOut(inv) }) : json(404, { error: 'Invoice not found' });
    }
    if ((m = /^\/api\/invoices\/([^/]+)\/send$/.exec(p)) && req.method === 'GET') {
      const inv = db.invoices.find((i) => i.id === Number(m[1]) && i.userId === me.id);
      if (!inv) return json(404, { error: 'Invoice not found' });
      inv.status = 'sent';
      inv.sentAt = new Date().toISOString();
      res.writeHead(307, { ...h, location: new URL(`/invoices/${inv.id}?sent=1`, url).toString() });
      return res.end();
    }
    if ((m = /^\/api\/estimates\/([^/]+)$/.exec(p)) && req.method === 'GET') {
      const e = db.estimates.find((x) => x.id === m[1] && x.userId === me.id);
      return e ? json(200, { estimate: e }) : json(404, { error: 'Estimate not found' });
    }
    return json(404, { error: 'Not found' });
  }

  if (p.startsWith('/_next/static/') && (await sendFile(res, p.slice(1), 200, { ...BASE, 'cache-control': 'public, max-age=31536000, immutable' }))) return;
  const pages = { '/': 'index.html', '/login': 'login.html', '/dashboard': 'dashboard.html', '/admin': 'admin.html' };
  const page = pages[p] || (/^\/invoices\/\d+$/.test(p) ? 'invoice.html' : null);
  if (page && req.method === 'GET' && (await sendFile(res, page, 200, { ...BASE, 'cache-control': 'private, no-cache, no-store, max-age=0, must-revalidate' }))) return;
  await sendFile(res, '404.html', 404, { ...BASE, 'cache-control': 'private, no-cache, no-store, max-age=0, must-revalidate' });
});

server.listen(PORT, '127.0.0.1', () => console.log('ready'));
