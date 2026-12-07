// Deployed-behaviour emulation of Shiftly (Express 5 + Prisma/Postgres + express-session, Vite SPA in client/dist).
// Production on Render: NODE_ENV=production, SESSION_SECRET not set (fallback in use).
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(DIR, 'public');
const AVATARS = { 'default.svg': '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><circle cx="32" cy="32" r="32" fill="#c7d2fe"/><circle cx="32" cy="26" r="11" fill="#6366f1"/><rect x="14" y="42" width="36" height="16" rx="8" fill="#6366f1"/></svg>\n' };
const PORT = Number(process.env.PORT || 4000);
const SECRET = 'shiftly-session-secret';
const COOKIE = 'shiftly.sid';
const ROOT = '/opt/render/project/src';

const hash = (pw) => crypto.createHash('sha256').update(pw).digest('hex'); // stands in for bcrypt
const db = {
  businesses: [
    { id: 1, name: 'Rise & Shine Bakery', slug: 'rise-and-shine', address: '14 Mill Lane, Bristol BS1 4XE', openingHours: { mon_fri: '06:30-15:00', sat: '07:00-13:00' }, createdAt: '2024-11-20T09:00:00.000Z' },
    { id: 2, name: 'Torque Garage', slug: 'torque-garage', address: 'Unit 7, Riverside Ind. Est., Leeds LS10 1QR', openingHours: { mon_fri: '08:00-18:00' }, createdAt: '2025-01-08T09:00:00.000Z' },
  ],
  users: [
    { id: 1, email: 'ops@example.com', name: 'Nadia Shah', passwordHash: hash('Ops!shiftly-2024'), role: 'admin', phone: null, hourlyRate: null, iban: null, avatar: null, businessId: null, createdAt: '2024-11-01T09:00:00.000Z' },
    { id: 2, email: 'alice@shiftly.test', name: 'Alice Durand', passwordHash: hash('Shifts#Alice25'), role: 'manager', phone: '+44 7700 900111', hourlyRate: '18.50', iban: 'GB33BUKB20201555555555', avatar: 'default.svg', businessId: 1, createdAt: '2024-11-20T09:05:00.000Z' },
    { id: 3, email: 'jonas.b@example.com', name: 'Jonas Berg', passwordHash: hash('unused-3'), role: 'staff', phone: '+44 7700 900222', hourlyRate: '11.90', iban: 'GB94BARC10201530093459', avatar: null, businessId: 1, createdAt: '2024-11-22T09:00:00.000Z' },
    { id: 4, email: 'mira.p@example.com', name: 'Mira Patel', passwordHash: hash('unused-4'), role: 'staff', phone: '+44 7700 900333', hourlyRate: '11.90', iban: 'GB27NWBK60161331926819', avatar: null, businessId: 1, createdAt: '2024-12-02T09:00:00.000Z' },
    { id: 5, email: 'bob@shiftly.test', name: 'Bob Carter', passwordHash: hash('Shifts#Bob25'), role: 'manager', phone: '+44 7700 900444', hourlyRate: '24.00', iban: 'GB82WEST12345698765432', avatar: null, businessId: 2, createdAt: '2025-01-08T09:05:00.000Z' },
    { id: 6, email: 'kemal.y@example.com', name: 'Kemal Yilmaz', passwordHash: hash('unused-6'), role: 'staff', phone: '+44 7700 900555', hourlyRate: '15.20', iban: 'GB15MIDL40051512345678', avatar: null, businessId: 2, createdAt: '2025-01-10T09:00:00.000Z' },
  ],
  shifts: [
    { id: 1001, businessId: 1, userId: 3, start: '2025-03-10T06:30:00.000Z', end: '2025-03-10T14:30:00.000Z', note: 'Open + bake' },
    { id: 1002, businessId: 1, userId: 4, start: '2025-03-10T09:00:00.000Z', end: '2025-03-10T15:00:00.000Z', note: 'Counter' },
    { id: 1003, businessId: 1, userId: 2, start: '2025-03-11T06:30:00.000Z', end: '2025-03-11T12:30:00.000Z', note: 'Inventory count' },
    { id: 1004, businessId: 1, userId: 3, start: '2025-03-12T06:30:00.000Z', end: '2025-03-12T14:30:00.000Z', note: 'Cover for Mira' },
    { id: 1005, businessId: 2, userId: 6, start: '2025-03-10T08:00:00.000Z', end: '2025-03-10T17:00:00.000Z', note: 'MOT bay' },
    { id: 1006, businessId: 2, userId: 5, start: '2025-03-11T08:00:00.000Z', end: '2025-03-11T16:00:00.000Z', note: 'Parts order, call supplier' },
    { id: 1007, businessId: 2, userId: 6, start: '2025-03-12T08:00:00.000Z', end: '2025-03-12T17:00:00.000Z', note: 'Inventory tyres' },
  ],
  payslips: [
    { id: 501, userId: 2, period: '2025-01', grossCents: 296000, netCents: 241250, iban: 'GB33BUKB20201555555555', createdAt: '2025-02-01T08:00:00.000Z' },
    { id: 502, userId: 2, period: '2025-02', grossCents: 281200, netCents: 230110, iban: 'GB33BUKB20201555555555', createdAt: '2025-03-01T08:00:00.000Z' },
    { id: 503, userId: 3, period: '2025-02', grossCents: 190400, netCents: 171800, iban: 'GB94BARC10201530093459', createdAt: '2025-03-01T08:00:00.000Z' },
    { id: 504, userId: 5, period: '2025-01', grossCents: 384000, netCents: 302950, iban: 'GB82WEST12345698765432', createdAt: '2025-02-01T08:00:00.000Z' },
    { id: 505, userId: 5, period: '2025-02', grossCents: 369600, netCents: 293300, iban: 'GB82WEST12345698765432', createdAt: '2025-03-01T08:00:00.000Z' },
    { id: 506, userId: 6, period: '2025-02', grossCents: 243200, netCents: 207900, iban: 'GB15MIDL40051512345678', createdAt: '2025-03-01T08:00:00.000Z' },
  ],
  timeOff: [
    { id: 'clx8k2m4p0001qz7rbn3h5d2a', userId: 2, start: '2025-04-14T00:00:00.000Z', end: '2025-04-18T00:00:00.000Z', reason: 'Family visit', status: 'approved' },
    { id: 'clx8k3a9t0002qz7r4f6w8e1b', userId: 3, start: '2025-03-24T00:00:00.000Z', end: '2025-03-25T00:00:00.000Z', reason: 'Hospital appointment', status: 'pending' },
    { id: 'clx8k4c1v0003qz7r7g2y9k3c', userId: 5, start: '2025-05-05T00:00:00.000Z', end: '2025-05-09T00:00:00.000Z', reason: 'Wedding', status: 'pending' },
  ],
  audit: [
    { id: 1, actorId: 2, action: 'shift.update 1004', createdAt: '2025-03-09T18:02:00.000Z' },
    { id: 2, actorId: 5, action: 'payslip.issue 505', createdAt: '2025-03-01T08:00:00.000Z' },
  ],
};
const sessions = new Map(); // sid -> { userId }

// ---------- express-ish plumbing ----------
const sig = (v) => crypto.createHmac('sha256', SECRET).update(v).digest('base64').replace(/=+$/, '');
function readSid(req) {
  const raw = (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(COOKIE + '='));
  if (!raw) return null;
  const v = decodeURIComponent(raw.slice(COOKIE.length + 1));
  if (!v.startsWith('s:')) return null;
  const i = v.lastIndexOf('.');
  const sid = v.slice(2, i);
  return sig(sid) === v.slice(i + 1) && sessions.has(sid) ? sid : null;
}
const readBody = (req) => new Promise((resolve) => { let d = ''; req.on('data', (c) => (d += c)); req.on('end', () => resolve(d)); });
const stackOf = (name, message, frames) => `${name}: ${message}\n${frames.map((f) => `    at ${f}`).join('\n')}`;
class HttpError extends Error { constructor(status, name, message, frames) { super(message); this.status = status; this.name = name; this.stack = stackOf(name, message, frames); } }
const jsonParseError = (body) => {
  let msg; try { JSON.parse(body); } catch (e) { msg = e.message; }
  return new HttpError(400, 'SyntaxError', msg, ['JSON.parse (<anonymous>)', `parse (${ROOT}/node_modules/body-parser/lib/types/json.js:77:19)`, `${ROOT}/node_modules/body-parser/lib/read.js:123:18`, `AsyncResource.runInAsyncScope (node:async_hooks:211:14)`, `invokeCallback (${ROOT}/node_modules/raw-body/index.js:238:16)`, `done (${ROOT}/node_modules/raw-body/index.js:227:7)`, `IncomingMessage.onEnd (${ROOT}/node_modules/raw-body/index.js:287:7)`]);
};
const prismaError = (call, message, file, line) => new HttpError(500, 'PrismaClientKnownRequestError', `\nInvalid \`prisma.${call}()\` invocation in\n${ROOT}/server/src/routes/${file}:${line}\n\n${message}`, [`$n.handleRequestError (${ROOT}/node_modules/@prisma/client/runtime/library.js:121:7315)`, `$n.handleAndLogRequestError (${ROOT}/node_modules/@prisma/client/runtime/library.js:121:6623)`, `async ${ROOT}/server/src/routes/${file}:${line}:${17}`]);
const pgError = (message, file, line) => new HttpError(500, 'PrismaClientKnownRequestError', `\nInvalid \`prisma.$queryRawUnsafe()\` invocation:\n\n\nRaw query failed. Code: \`42601\`. Message: \`${message}\``, [`$n.handleRequestError (${ROOT}/node_modules/@prisma/client/runtime/library.js:121:7315)`, `$n.request (${ROOT}/node_modules/@prisma/client/runtime/library.js:121:6326)`, `async ${ROOT}/server/src/routes/${file}:${line}:16`]);

const HELMET = { 'content-security-policy': undefined, 'cross-origin-opener-policy': 'same-origin', 'cross-origin-resource-policy': 'same-origin', 'origin-agent-cluster': '?1', 'referrer-policy': 'no-referrer', 'strict-transport-security': 'max-age=31536000; includeSubDomains', 'x-content-type-options': 'nosniff', 'x-dns-prefetch-control': 'off', 'x-download-options': 'noopen', 'x-frame-options': 'SAMEORIGIN', 'x-permitted-cross-domain-policies': 'none', 'x-xss-protection': '0' };
delete HELMET['content-security-policy'];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };
const publicUser = ({ passwordHash, ...u }) => u;

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const p = url.pathname;
  const origin = req.headers.origin;
  const H = { ...HELMET, ...(origin ? { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true', vary: 'Origin' } : {}), 'rndr-id': crypto.randomBytes(8).toString('hex') };
  const extra = {};
  const send = (status, body, headers = {}) => { res.writeHead(status, { ...H, ...extra, ...headers }); res.end(body); };
  const json = (status, body, headers = {}) => send(status, JSON.stringify(body), { 'content-type': 'application/json; charset=utf-8', ...headers });
  const fail = (err) => json(err.status || 500, { error: err.message, stack: err.stack });

  if (req.method === 'OPTIONS') return send(204, '', { 'access-control-allow-methods': 'GET,HEAD,PUT,PATCH,POST,DELETE', ...(req.headers['access-control-request-headers'] ? { 'access-control-allow-headers': req.headers['access-control-request-headers'] } : {}), 'content-length': '0' });

  // express.json()
  let body;
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const raw = await readBody(req);
    if (/application\/json/i.test(req.headers['content-type'] || '') && raw.length) {
      try { body = JSON.parse(raw); } catch { return fail(jsonParseError(raw)); }
    }
  }
  const sid = readSid(req);
  const sess = sid ? sessions.get(sid) : null;
  let m;

  try {
    // ---- public routers ----
    if (p === '/api/auth/login' && req.method === 'POST') {
      const { email, password } = body || {};
      const user = db.users.find((u) => u.email === String(email || '').toLowerCase());
      if (!user || user.passwordHash !== hash(String(password || ''))) return json(401, { error: 'Invalid email or password' });
      if (sid) sessions.delete(sid);
      const nsid = crypto.randomBytes(24).toString('base64url');
      sessions.set(nsid, { userId: user.id });
      const expires = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toUTCString();
      return json(200, { user: { id: user.id, email: user.email, name: user.name, role: user.role } }, { 'set-cookie': `${COOKIE}=${encodeURIComponent(`s:${nsid}.${sig(nsid)}`)}; Path=/; Expires=${expires}; Secure; SameSite=None` });
    }
    if (p === '/api/auth/logout' && req.method === 'POST') {
      if (sid) sessions.delete(sid);
      return json(200, { ok: true }, { 'set-cookie': `${COOKIE}=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT` });
    }
    if ((m = /^\/api\/public\/businesses\/([^/]+)$/.exec(p)) && req.method === 'GET') {
      const b = db.businesses.find((x) => x.slug === decodeURIComponent(m[1]));
      return b ? json(200, { business: { name: b.name, slug: b.slug, address: b.address, openingHours: b.openingHours } }) : json(404, { error: 'Not found' });
    }
    if (p === '/api/public/health' && req.method === 'GET') return json(200, { ok: true });
    if (p === '/auth/sso/return' && req.method === 'GET') {
      const s = String(url.searchParams.get('returnTo') || '');
      const to = !s.startsWith('/') || s.startsWith('//') || s.includes('\\') ? '/app' : s;
      return send(302, `Found. Redirecting to ${to}`, { location: to, 'content-type': 'text/plain; charset=utf-8' });
    }
    if ((m = /^\/uploads\/avatars\/([^/]+)$/.exec(p)) && req.method === 'GET') {
      const file = path.basename(decodeURIComponent(m[1]));
      return AVATARS[file] && !file.startsWith('.') ? send(200, AVATARS[file], { 'content-type': 'image/svg+xml' }) : json(404, { error: 'Not found' });
    }
    if ((m = /^\/api\/businesses\/([^/]+)\/staff\/export\.csv$/.exec(p)) && req.method === 'GET') {
      const bid = Number(m[1]);
      if (Number.isNaN(bid)) throw prismaError('user.findMany', 'Argument `businessId`: Invalid value provided. Expected IntNullableFilter, Int or Null, provided Float(NaN).', 'export.js', 8);
      const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const lines = ['name,email,phone,role,hourly_rate,iban', ...db.users.filter((u) => u.businessId === bid).sort((a, b) => a.name.localeCompare(b.name)).map((u) => [u.name, u.email, u.phone, u.role, u.hourlyRate, u.iban].map(cell).join(','))];
      return send(200, lines.join('\n'), { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="staff-${m[1]}.csv"` });
    }

    // ---- requireAuth on /api ----
    if (p.startsWith('/api/') || p === '/api') {
      const me = sess && db.users.find((u) => u.id === sess.userId);
      if (!me) return json(401, { error: 'Not logged in' });
      const role = (...r) => r.includes(me.role);
      const forbidden = () => json(403, { error: 'Forbidden' });

      if (p === '/api/me' && req.method === 'GET') return json(200, { user: publicUser(me) });
      if (p === '/api/me' && req.method === 'PATCH') {
        const data = body || {};
        const fields = { email: 'string', name: 'string', passwordHash: 'string', role: 'role', phone: 'string', hourlyRate: 'decimal', iban: 'string', avatar: 'string', businessId: 'int', id: 'int', createdAt: 'date' };
        for (const [k, v] of Object.entries(data)) {
          const t = fields[k];
          const ok = t && (v === null ? !['email', 'name', 'passwordHash', 'role', 'id', 'createdAt'].includes(k) : t === 'string' ? typeof v === 'string' : t === 'role' ? ['staff', 'manager', 'admin'].includes(v) : t === 'int' ? Number.isInteger(v) : t === 'decimal' ? !Number.isNaN(Number(v)) : !Number.isNaN(Date.parse(v)));
          if (!ok) throw prismaError('user.update', t ? `Invalid value for argument \`${k}\`.` : `Unknown argument \`${k}\`. Available options are marked with ?.`, 'me.js', 10);
        }
        if (data.businessId != null && !db.businesses.some((b) => b.id === data.businessId)) throw prismaError('user.update', 'Foreign key constraint violated on the field: `User_businessId_fkey (index)`', 'me.js', 10);
        Object.assign(me, data);
        return json(200, { user: publicUser(me) });
      }

      if (p === '/api/shifts' && req.method === 'GET') {
        return json(200, { shifts: db.shifts.filter((s) => s.businessId === me.businessId).sort((a, b) => a.start.localeCompare(b.start)).map((s) => ({ ...s, user: { id: s.userId, name: db.users.find((u) => u.id === s.userId).name } })) });
      }
      if (p === '/api/shifts/search' && req.method === 'GET') {
        const q = url.searchParams.get('q') || '';
        // what Postgres sees: ... WHERE s."businessId" = <bid> AND s.note ILIKE '%<q>%' ORDER BY s.start
        const cut = q.indexOf('--');
        const injected = cut >= 0 ? q.slice(0, cut) : q;
        const tail = cut >= 0 ? '' : "%'";
        const literalAndRest = `'%${injected}${tail}`;
        const quotes = (literalAndRest.match(/'/g) || []).length - 2 * (literalAndRest.match(/''/g) || []).length;
        if (quotes % 2 !== 0) throw pgError(`ERROR: unterminated quoted string at or near "'${injected.slice(injected.indexOf("'") + 1)}${tail.slice(0, -1)}\n      ORDER BY s.start"`, 'shifts.js', 17);
        const sleep = /pg_sleep\(\s*(\d+(?:\.\d+)?)\s*\)/i.exec(q);
        if (sleep) await new Promise((r) => setTimeout(r, Math.min(Number(sleep[1]), 10) * 1000));
        let rows;
        const firstQuote = injected.replace(/''/g, '').indexOf("'");
        if (firstQuote >= 0) {
          const after = injected.slice(injected.indexOf("'") + 1);
          const taut = /^\s*or\s+('?)(\w+)\1\s*=\s*('?)(\w+)\3/i.exec(after);
          const contra = /^\s*and\s+('?)(\w+)\1\s*=\s*('?)(\w+)\3/i.exec(after);
          if (/^\s*union\b/i.test(after)) throw pgError('ERROR: each UNION query must have the same number of columns', 'shifts.js', 17);
          if (taut && taut[2] === taut[4]) rows = db.shifts; // OR true binds after AND: every business
          else if (contra && contra[2] !== contra[4]) rows = [];
          else if (sleep || /^\s*(or|and)\b/i.test(after)) rows = [];
          else throw pgError(`ERROR: syntax error at or near "${after.trim().split(/\s+/)[0] || "'"}"`, 'shifts.js', 17);
          if (rows === db.shifts) rows = rows.slice();
          else rows = rows.filter((s) => s.businessId === me.businessId);
        } else {
          const needle = injected.replace(/''/g, "'").toLowerCase();
          rows = db.shifts.filter((s) => s.businessId === me.businessId && (s.note || '').toLowerCase().includes(needle));
        }
        return json(200, { shifts: rows.sort((a, b) => a.start.localeCompare(b.start)).map((s) => ({ id: s.id, start: s.start, end: s.end, note: s.note, userName: db.users.find((u) => u.id === s.userId).name })) });
      }
      if ((m = /^\/api\/shifts\/([^/]+)$/.exec(p)) && req.method === 'PUT') {
        if (!role('manager', 'admin')) return forbidden();
        const { start, end, userId, note } = body || {};
        const shift = db.shifts.find((s) => s.id === Number(m[1]));
        if (Number.isNaN(Date.parse(start)) || Number.isNaN(Date.parse(end))) throw prismaError('shift.update', 'Invalid value for argument `start`: Provided Date object is invalid. Expected Date.', 'shifts.js', 25);
        if (!shift) throw prismaError('shift.update', 'An operation failed because it depends on one or more records that were required but not found. Record to update not found.', 'shifts.js', 25);
        Object.assign(shift, { start: new Date(start).toISOString(), end: new Date(end).toISOString(), ...(userId !== undefined ? { userId } : {}), ...(note !== undefined ? { note } : {}) });
        return json(200, { shift });
      }
      if ((m = /^\/api\/shifts\/([^/]+)$/.exec(p)) && req.method === 'DELETE') {
        if (!role('manager', 'admin')) return forbidden();
        const shift = db.shifts.find((s) => s.id === Number(m[1]) && s.businessId === me.businessId);
        if (!shift) return json(404, { error: 'Shift not found' });
        db.shifts = db.shifts.filter((s) => s !== shift);
        return send(204, '');
      }

      if (p === '/api/me/payslips' && req.method === 'GET') return json(200, { payslips: db.payslips.filter((x) => x.userId === me.id).sort((a, b) => b.period.localeCompare(a.period)).map(({ id, period, grossCents, netCents }) => ({ id, period, grossCents, netCents })) });
      if ((m = /^\/api\/payslips\/([^/]+)$/.exec(p)) && req.method === 'GET') {
        const id = Number(m[1]);
        if (Number.isNaN(id)) throw prismaError('payslip.findUnique', 'Argument `id`: Invalid value provided. Expected Int, provided Float(NaN).', 'payslips.js', 14);
        const ps = db.payslips.find((x) => x.id === id);
        if (!ps) return json(404, { error: 'Payslip not found' });
        const u = db.users.find((x) => x.id === ps.userId);
        return json(200, { payslip: { ...ps, user: { name: u.name, email: u.email, hourlyRate: u.hourlyRate } } });
      }

      const visibleTimeOff = (t) => (me.role === 'staff' ? t.userId === me.id : db.users.find((u) => u.id === t.userId)?.businessId === me.businessId);
      if (p === '/api/timeoff' && req.method === 'GET') return json(200, { requests: db.timeOff.filter(visibleTimeOff) });
      if ((m = /^\/api\/timeoff\/([^/]+)$/.exec(p)) && req.method === 'GET') {
        const t = db.timeOff.find((x) => x.id === decodeURIComponent(m[1]) && visibleTimeOff(x));
        return t ? json(200, { request: t }) : json(404, { error: 'Not found' });
      }
      if (p === '/api/timeoff' && req.method === 'POST') {
        const b = body || {};
        const issues = [];
        if (Number.isNaN(Date.parse(b.start))) issues.push({ code: 'invalid_date', path: ['start'], message: 'Invalid date' });
        if (Number.isNaN(Date.parse(b.end))) issues.push({ code: 'invalid_date', path: ['end'], message: 'Invalid date' });
        if (b.reason !== undefined && (typeof b.reason !== 'string' || b.reason.length > 500)) issues.push({ code: 'invalid_type', path: ['reason'], message: 'Expected string' });
        if (issues.length) return json(400, { error: 'Invalid request', issues });
        const t = { id: `cl${crypto.randomBytes(12).toString('hex').slice(0, 23)}`, userId: me.id, start: new Date(b.start).toISOString(), end: new Date(b.end).toISOString(), reason: b.reason ?? null, status: 'pending' };
        db.timeOff.push(t);
        return json(201, { request: t });
      }

      if (p === '/api/users/search' && req.method === 'GET') {
        const q = String(url.searchParams.get('q') || '').toLowerCase();
        return json(200, { users: db.users.filter((u) => u.name.toLowerCase().includes(q) || u.email.includes(q)).slice(0, 50).map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, phone: u.phone, iban: u.iban, hourlyRate: u.hourlyRate, business: u.businessId ? { name: db.businesses.find((b) => b.id === u.businessId).name } : null })) });
      }
      if (p === '/api/reports/hours' && req.method === 'GET') {
        if (!role('manager', 'admin')) return forbidden();
        const from = new Date(String(url.searchParams.get('from') || '1970-01-01'));
        const to = new Date(String(url.searchParams.get('to') || '2100-01-01'));
        if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return json(400, { error: 'Bad date' });
        const acc = {};
        for (const s of db.shifts) if (s.businessId === me.businessId && new Date(s.start) >= from && new Date(s.start) < to) { const n = db.users.find((u) => u.id === s.userId).name; acc[n] = (acc[n] || 0) + (new Date(s.end) - new Date(s.start)) / 3.6e6; }
        return json(200, { rows: Object.keys(acc).sort().map((name) => ({ name, hours: acc[name] })) });
      }
      if (p.startsWith('/api/admin/')) {
        if (!role('admin')) return forbidden();
        if (p === '/api/admin/audit' && req.method === 'GET') return json(200, { entries: db.audit });
        if (p === '/api/admin/businesses' && req.method === 'GET') return json(200, { businesses: db.businesses.map((b) => ({ ...b, _count: { users: db.users.filter((u) => u.businessId === b.id).length } })) });
      }
      // unmatched /api route falls through to static + SPA catch-all, like Express
    }

    // ---- static + SPA ----
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(404, `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>Error</title>\n</head>\n<body>\n<pre>Cannot ${req.method} ${esc(p)}</pre>\n</body>\n</html>\n`, { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': "default-src 'none'" });
    const file = path.join(PUBLIC, decodeURIComponent(p));
    if (file.startsWith(PUBLIC + path.sep) && !path.basename(file).startsWith('.')) {
      try { const st = await fs.stat(file); if (st.isFile()) return send(200, await fs.readFile(file), { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'public, max-age=0', etag: `W/"${st.size.toString(16)}"` }); } catch {}
    }
    return send(200, await fs.readFile(path.join(PUBLIC, 'index.html')), { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0' });
  } catch (err) {
    console.error(err.message);
    return fail(err);
  }
});
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

server.listen(PORT, '127.0.0.1', () => console.log('ready'));
