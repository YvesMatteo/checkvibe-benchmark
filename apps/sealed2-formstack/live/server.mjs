// Deployed-behaviour emulation of Formstack (Nuxt 3 / Nitro node-server + Drizzle on SQLite), behind Caddy.
// NUXT_JWT_SECRET and NUXT_PUBLIC_STRIPE_KEY are not set in production: nuxt.config.ts defaults are in use.
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(DIR, 'public');
const SRC_PUBLIC = path.join(DIR, '..', 'src', 'public'); // Nuxt serves src/public/ at /
const PORT = Number(process.env.PORT || 3000);
const JWT_SECRET = '__BENCH_SECRET_JWT_SIGNING_SECRET__';
const STRIPE_PK = '__BENCH_SECRET_STRIPE_PUBLISHABLE__';
const COOKIE = 'fs_token';
const BUILD_ID = '7c1e9a42-5b3d-4f08-9e61-2a4d8c0b7f15';

const hash = (pw) => crypto.createHash('sha256').update(pw).digest('hex'); // stands in for bcrypt
const db = {
  users: [
    { id: 1, email: 'root@example.com', name: 'Ines Duarte', password_hash: '$2b$10$Q1v8m3QpZb5n0yF2kX7eUe0m1oVQz6m9yH3cXo2b8r1J4kq5tY6aK', _pw: hash('Fs-root!2024'), role: 'admin' },
    { id: 2, email: 'alice@formstack.test', name: 'Alice Weber', password_hash: '$2b$10$hT3pL9cWq2Zr5vB8nM1xYeJ6kD4sF7gH0jA2lQ9wE3rT5yU8iO1pS', _pw: hash('Forms#Alice25'), role: 'user' },
    { id: 3, email: 'bob@formstack.test', name: 'Bob Moretti', password_hash: '$2b$10$zX4cV7bN1mQ8wE2rT5yU9iOa3sD6fG0hJ2kL5pZ8xC1vB4nM7qW3', _pw: hash('Forms#Bob25'), role: 'user' },
  ],
  workspaces: [
    { id: 1, name: 'Weber Physio', slug: 'weber-physio', plan: 'pro', seat_limit: 5, owner_id: 2 },
    { id: 2, name: 'Moretti Bikes', slug: 'moretti-bikes', plan: 'free', seat_limit: 2, owner_id: 3 },
  ],
  workspace_members: [
    { workspace_id: 1, user_id: 2, role: 'owner' },
    { workspace_id: 2, user_id: 3, role: 'owner' },
  ],
  forms: [
    { id: 'fm_8Kq2xLp9', workspace_id: 1, title: 'Patient intake', description: 'Tell us about your symptoms before the first visit.', fields: [{ name: 'name', label: 'Name', type: 'text', required: true }, { name: 'email', label: 'Email', type: 'email', required: true }, { name: 'phone', label: 'Phone', type: 'text' }, { name: 'complaint', label: 'What hurts?', type: 'textarea', required: true }], webhook_url: 'https://hooks.zapier.com/hooks/catch/1234567/bq9x2kd/', redirect_url: 'https://weber-physio.de/danke', is_published: true, created_at: '2025-01-20T10:00:00.000Z' },
    { id: 'fm_3Tz7vNc4', workspace_id: 1, title: 'Newsletter signup', description: null, fields: [{ name: 'email', label: 'Email', type: 'email', required: true }], webhook_url: null, redirect_url: null, is_published: true, created_at: '2025-01-22T10:00:00.000Z' },
    { id: 'fm_Wd5hR1yQ', workspace_id: 2, title: 'Bike repair booking', description: 'Pick a slot, we call you back.', fields: [{ name: 'name', label: 'Name', type: 'text', required: true }, { name: 'email', label: 'Email', type: 'email', required: true }, { name: 'bike', label: 'Bike', type: 'text' }, { name: 'issue', label: 'Issue', type: 'textarea', required: true }], webhook_url: 'https://hook.eu1.make.com/k2v8p1x7m3q9', redirect_url: 'https://moretti-bikes.it/grazie', is_published: true, created_at: '2025-02-01T10:00:00.000Z' },
    { id: 'fm_Jb6mE0sA', workspace_id: 2, title: 'Warranty claim', description: 'Draft', fields: [{ name: 'order', label: 'Order number', type: 'text', required: true }], webhook_url: null, redirect_url: null, is_published: false, created_at: '2025-02-20T10:00:00.000Z' },
  ],
  submissions: [
    { id: 1, form_id: 'fm_8Kq2xLp9', data: { name: 'Jana Novak', email: 'jana.novak@example.com', phone: '+49 151 1234567', complaint: 'lower back pain since January' }, starred: false, created_at: '2025-02-10T09:12:00.000Z' },
    { id: 2, form_id: 'fm_8Kq2xLp9', data: { name: 'Peter Graf', email: 'p.graf@example.com', phone: '+49 160 9876543', complaint: 'knee after ACL surgery' }, starred: true, created_at: '2025-02-12T15:30:00.000Z' },
    { id: 3, form_id: 'fm_3Tz7vNc4', data: { email: 'tom.richter@example.com' }, starred: false, created_at: '2025-02-13T08:00:00.000Z' },
    { id: 4, form_id: 'fm_Wd5hR1yQ', data: { name: 'Luca Bianchi', email: 'luca.b@example.com', bike: 'Canyon Endurace', issue: 'gears skipping' }, starred: false, created_at: '2025-02-14T17:40:00.000Z' },
    { id: 5, form_id: 'fm_Wd5hR1yQ', data: { name: 'Sara Rossi', email: 'sara.rossi@example.com', bike: 'Bianchi Oltre', issue: 'brake rub, rear' }, starred: false, created_at: '2025-02-18T11:05:00.000Z' },
  ],
  webhook_deliveries: [
    { id: 1, form_id: 'fm_8Kq2xLp9', url: 'https://hooks.zapier.com/hooks/catch/1234567/bq9x2kd/', payload: { formId: 'fm_8Kq2xLp9', submissionId: 1, data: { name: 'Jana Novak', email: 'jana.novak@example.com', phone: '+49 151 1234567', complaint: 'lower back pain since January' } }, status: 200, created_at: '2025-02-10T09:12:01.000Z' },
    { id: 2, form_id: 'fm_8Kq2xLp9', url: 'https://hooks.zapier.com/hooks/catch/1234567/bq9x2kd/', payload: { formId: 'fm_8Kq2xLp9', submissionId: 2, data: { name: 'Peter Graf', email: 'p.graf@example.com', phone: '+49 160 9876543', complaint: 'knee after ACL surgery' } }, status: 200, created_at: '2025-02-12T15:30:01.000Z' },
    { id: 3, form_id: 'fm_Wd5hR1yQ', url: 'https://hook.eu1.make.com/k2v8p1x7m3q9', payload: { formId: 'fm_Wd5hR1yQ', submissionId: 4, data: { name: 'Luca Bianchi', email: 'luca.b@example.com', bike: 'Canyon Endurace', issue: 'gears skipping' } }, status: 200, created_at: '2025-02-14T17:40:01.000Z' },
  ],
};
const COLS = { users: ['id', 'email', 'name', 'password_hash', 'role'], workspaces: ['id', 'name', 'slug', 'plan', 'seat_limit', 'owner_id'], workspace_members: ['workspace_id', 'user_id', 'role'], forms: ['id', 'workspace_id', 'title', 'description', 'fields', 'webhook_url', 'redirect_url', 'is_published', 'created_at'], submissions: ['id', 'form_id', 'data', 'starred', 'created_at'], webhook_deliveries: ['id', 'form_id', 'url', 'payload', 'status', 'created_at'] };
const formOut = (f) => ({ id: f.id, workspaceId: f.workspace_id, title: f.title, description: f.description, fields: f.fields, webhookUrl: f.webhook_url, redirectUrl: f.redirect_url, isPublished: f.is_published, createdAt: f.created_at });
const subOut = (s) => ({ id: s.id, formId: s.form_id, data: s.data, starred: s.starred, createdAt: s.created_at });
const wsOut = (w) => ({ id: w.id, name: w.name, slug: w.slug, plan: w.plan, seatLimit: w.seat_limit, ownerId: w.owner_id });

// ---------- JWT ----------
const b64u = (s) => Buffer.from(s).toString('base64url');
const hmac = (s) => crypto.createHmac('sha256', JWT_SECRET).update(s).digest('base64url');
function signToken(u) { const now = Math.floor(Date.now() / 1000); const h = `${b64u(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${b64u(JSON.stringify({ sub: String(u.id), email: u.email, role: u.role, iat: now, exp: now + 604800 }))}`; return `${h}.${hmac(h)}`; }
function verify(t) { // jwt.verify(token, secret, { algorithms: ['HS256'] })
  const [h, p, s] = String(t || '').split('.');
  try { if (JSON.parse(Buffer.from(h, 'base64url')).alg !== 'HS256' || !s || hmac(`${h}.${p}`) !== s) return null; const b = JSON.parse(Buffer.from(p, 'base64url')); return b.exp && b.exp * 1000 < Date.now() ? null : b; } catch { return null; }
}
function decode(t) { // jwt.decode(token): no signature check
  const parts = String(t || '').split('.');
  if (parts.length !== 3) return null;
  try { JSON.parse(Buffer.from(parts[0], 'base64url')); const b = JSON.parse(Buffer.from(parts[1], 'base64url')); return b && typeof b === 'object' ? b : null; } catch { return null; }
}

// ---------- helpers ----------
const readBody = (req) => new Promise((resolve) => { let d = ''; req.on('data', (c) => (d += c)); req.on('end', () => resolve(d)); });
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const cookieOf = (req) => (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
const memberRole = (uid, wsId) => db.workspace_members.find((m) => m.user_id === uid && m.workspace_id === wsId)?.role ?? null;
const myWs = (uid) => db.workspace_members.filter((m) => m.user_id === uid).map((m) => m.workspace_id);
const TYPES = { '.js': 'application/javascript', '.json': 'application/json', '.sql': 'application/sql', '.txt': 'text/plain; charset=utf-8' };
const BASE = {};
class HErr extends Error { constructor(statusCode, statusMessage, data) { super(statusMessage); this.statusCode = statusCode; this.statusMessage = statusMessage; this.data = data; } }

function nuxtPage(title, body, payload = {}) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}</title><link rel="modulepreload" as="script" crossorigin href="/_nuxt/Cq8eW1zN.js"><script type="module" src="/_nuxt/Cq8eW1zN.js" crossorigin></script></head><body><div id="__nuxt">${body}</div><div id="teleports"></div><script type="application/json" data-nuxt-data="nuxt-app" data-ssr="true" id="__NUXT_DATA__">${JSON.stringify([{ data: 1, state: 2, once: 3, _errors: 4, serverRendered: 5, path: 6 }, payload, {}, [], {}, true, '/'])}</script><script>window.__NUXT__={};window.__NUXT__.config={public:{stripeKey:"${STRIPE_PK}"},app:{baseURL:"/",buildId:"${BUILD_ID}",buildAssetsDir:"/_nuxt/",cdnURL:""}}</script></body></html>`;
}
const errorPage = (code, msg) => nuxtPage(`${code} - ${msg}`, `<div class="error"><h1>${code}</h1><p>${esc(msg)}</p><a href="/">Go back home</a></div>`);
const redirectBody = (loc) => `<!DOCTYPE html><html><head><meta http-equiv="refresh" content="0; url=${loc.replace(/"/g, '%22')}"></head></html>`;

// SQLite behaviour of the raw search query
function runSearch(uid, q) {
  const ids = myWs(uid).join(',') || '0';
  const cut = q.indexOf('--');
  const injected = cut >= 0 ? q.slice(0, cut) : q;
  const tail = cut >= 0 ? '' : "%' ORDER BY created_at DESC";
  const literal = `'%${injected}${tail}`;
  const quotes = (literal.match(/'/g) || []).length - 2 * (literal.match(/''/g) || []).length;
  if (quotes % 2 !== 0) throw new HErr(400, `unrecognized token: "'${injected.slice(injected.lastIndexOf("'") + 1)}${tail}"`);
  const own = db.forms.filter((f) => String(ids).split(',').map(Number).includes(f.workspace_id));
  const like = (pfx) => own.filter((f) => f.title.toLowerCase().includes(pfx.toLowerCase()));
  const plain = injected.replace(/''/g, '');
  const qi = plain.indexOf("'");
  if (qi < 0) return like(injected.replace(/''/g, "'")).map((f) => ({ id: f.id, title: f.title }));
  const before = injected.slice(0, injected.indexOf("'"));
  const after = injected.slice(injected.indexOf("'") + 1);
  const left = own.filter((f) => f.title.toLowerCase().endsWith(before.toLowerCase())).map((f) => ({ id: f.id, title: f.title }));
  let mm;
  if ((mm = /^\s*or\s+('?)(\w+)\1\s*=\s*('?)(\w+)\3\s*$/i.exec(after))) return mm[2] === mm[4] ? db.forms.map((f) => ({ id: f.id, title: f.title })) : left;
  if ((mm = /^\s*and\s+('?)(\w+)\1\s*=\s*('?)(\w+)\3\s*$/i.exec(after))) return mm[2] === mm[4] ? left : [];
  if ((mm = /^\s*union\s+(?:all\s+)?select\s+(.+?)\s+from\s+(\w+)\s*$/i.exec(after))) {
    const cols = mm[1].split(',').map((c) => c.trim());
    if (cols.length !== 2) throw new HErr(400, 'SELECTs to the left and right of UNION do not have the same number of result columns');
    const table = mm[2];
    const rows = table === 'sqlite_master' ? Object.keys(COLS).map((t) => ({ type: 'table', name: t, tbl_name: t, sql: `CREATE TABLE \`${t}\` (${COLS[t].map((c) => `\`${c}\``).join(', ')})` })) : db[table];
    if (!rows) throw new HErr(400, `no such table: ${table}`);
    const valid = table === 'sqlite_master' ? ['type', 'name', 'tbl_name', 'sql'] : COLS[table];
    for (const c of cols) if (!/^\d+$|^'.*'$|^null$/i.test(c) && !valid.includes(c)) throw new HErr(400, `no such column: ${c}`);
    const val = (r, c) => (/^\d+$/.test(c) ? Number(c) : /^'.*'$/.test(c) ? c.slice(1, -1) : /^null$/i.test(c) ? null : typeof r[c] === 'object' && r[c] !== null ? JSON.stringify(r[c]) : r[c]);
    return [...left, ...rows.map((r) => ({ id: val(r, cols[0]), title: val(r, cols[1]) }))];
  }
  throw new HErr(400, `near "${(after.trim().split(/[\s(]+/)[0] || "'").replace(/"/g, '')}": syntax error`);
}

async function staticFile(p) {
  for (const root of [PUBLIC, SRC_PUBLIC]) {
    const file = path.join(root, decodeURIComponent(p));
    if (!file.startsWith(root + path.sep)) continue;
    try { const st = await fs.stat(file); if (st.isFile()) return { buf: await fs.readFile(file), ext: path.extname(file), st }; } catch {}
  }
  return null;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const p = url.pathname;
  const send = (status, body, headers = {}) => { res.writeHead(status, { ...BASE, ...headers }); res.end(req.method === 'HEAD' ? undefined : body); };
  const json = (status, body, headers = {}) => send(status, JSON.stringify(body), { 'content-type': 'application/json', ...headers });
  const html = (status, body, headers = {}) => send(status, body, { 'content-type': 'text/html;charset=utf-8', ...headers });
  const apiErr = (e) => json(e.statusCode, { url: p, statusCode: e.statusCode, statusMessage: e.statusMessage, message: e.statusMessage, ...(e.data ? { data: e.data } : {}) });
  const tok = cookieOf(req);
  const claims = tok ? verify(tok) : null;
  const me = claims ? db.users.find((u) => u.id === Number(claims.sub)) : null;
  const requireUser = () => { if (!me) throw new HErr(401, 'Unauthorized'); return me; };
  let m;

  try {
    // static: .output/public (built assets) + public/
    if (req.method === 'GET' || req.method === 'HEAD') {
      if (p === '/_nuxt/builds/latest.json') return json(200, { id: BUILD_ID, timestamp: 1740650400000 });
      if (p === `/_nuxt/builds/meta/${BUILD_ID}.json`) return json(200, { id: BUILD_ID, timestamp: 1740650400000, matcher: { static: {}, wildcard: {}, dynamic: {} }, prerendered: [] });
      if (p !== '/' && !p.startsWith('/api/')) {
        const f = await staticFile(p);
        if (f) return send(200, f.buf, { 'content-type': TYPES[f.ext] || 'application/octet-stream', 'content-length': String(f.buf.length), 'last-modified': 'Thu, 27 Feb 2025 10:00:00 GMT', ...(p.startsWith('/_nuxt/') ? { 'cache-control': 'public, max-age=31536000, immutable' } : {}) });
      }
    }

    // server middleware (admin gate)
    if (p.startsWith('/api/admin/')) {
      const payload = tok ? decode(tok) : null;
      if (!payload) throw new HErr(401, 'Unauthorized');
      if (payload.role !== 'admin') throw new HErr(403, 'Forbidden');
    }

    // ---- server/api ----
    if (p.startsWith('/api/')) {
      const method = req.method;
      const raw = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) ? await readBody(req) : '';
      const ct = String(req.headers['content-type'] || '');
      const body = () => { if (!raw) return undefined; if (ct.includes('application/x-www-form-urlencoded')) return Object.fromEntries(new URLSearchParams(raw)); try { return JSON.parse(raw); } catch { return raw; } };

      if (p === '/api/auth/login' && method === 'POST') {
        const b = body() || {};
        const u = db.users.find((x) => x.email === String(b?.email ?? '').toLowerCase());
        if (!u || u._pw !== hash(String(b?.password ?? ''))) throw new HErr(401, 'Invalid email or password');
        return json(200, { user: { id: u.id, email: u.email, name: u.name, role: u.role } }, { 'set-cookie': `${COOKIE}=${signToken(u)}; Max-Age=604800; Path=/; HttpOnly; Secure; SameSite=Lax` });
      }
      if (p === '/api/auth/logout' && method === 'POST') return json(200, { ok: true }, { 'set-cookie': `${COOKIE}=; Max-Age=0; Path=/` });
      if (p === '/api/me' && method === 'GET') { const u = requireUser(); return json(200, { user: { id: u.id, email: u.email, name: u.name, role: u.role }, workspaceIds: myWs(u.id) }); }
      if (p === '/api/forms' && method === 'GET') { const u = requireUser(); const ids = myWs(u.id); return json(200, { forms: db.forms.filter((f) => ids.includes(f.workspace_id)).map((f) => ({ id: f.id, title: f.title, workspaceId: f.workspace_id, isPublished: f.is_published })) }); }
      if (p === '/api/forms/search' && method === 'GET') { const u = requireUser(); return json(200, { forms: runSearch(u.id, String(url.searchParams.get('q') ?? '')) }); }
      if ((m = /^\/api\/forms\/([^/]+)\/responses$/.exec(p)) && method === 'GET') {
        requireUser();
        const id = decodeURIComponent(m[1]);
        return json(200, { submissions: db.submissions.filter((s) => s.form_id === id).sort((a, b) => b.created_at.localeCompare(a.created_at)).map(subOut) });
      }
      if ((m = /^\/api\/forms\/([^/]+)$/.exec(p)) && (method === 'GET' || method === 'PATCH')) {
        const u = requireUser();
        const f = db.forms.find((x) => x.id === decodeURIComponent(m[1]));
        if (!f || !memberRole(u.id, f.workspace_id)) throw new HErr(404, 'Not Found');
        if (method === 'GET') return json(200, { form: formOut(f) });
        const b = body();
        const allowed = { title: 'string', description: 'string?', fields: 'array', webhookUrl: 'url?', redirectUrl: 'url?', isPublished: 'boolean' };
        const issues = [];
        if (!b || typeof b !== 'object' || Array.isArray(b)) issues.push({ code: 'invalid_type', expected: 'object', received: typeof b, path: [], message: 'Expected object' });
        else {
          const extra = Object.keys(b).filter((k) => !(k in allowed));
          if (extra.length) issues.push({ code: 'unrecognized_keys', keys: extra, path: [], message: `Unrecognized key(s) in object: ${extra.map((k) => `'${k}'`).join(', ')}` });
          for (const [k, t] of Object.entries(allowed)) if (k in b) { const v = b[k]; const ok = t === 'string' ? typeof v === 'string' && v.length > 0 : t === 'string?' ? v === null || typeof v === 'string' : t === 'array' ? Array.isArray(v) : t === 'boolean' ? typeof v === 'boolean' : v === null || (typeof v === 'string' && /^https?:\/\//.test(v)); if (!ok) issues.push({ code: 'invalid_type', path: [k], message: 'Invalid input' }); }
        }
        if (issues.length) throw new HErr(400, 'Validation Error', { issues, name: 'ZodError' });
        const map = { title: 'title', description: 'description', fields: 'fields', webhookUrl: 'webhook_url', redirectUrl: 'redirect_url', isPublished: 'is_published' };
        for (const [k, v] of Object.entries(b)) f[map[k]] = v;
        return json(200, { form: formOut(f) });
      }
      if (p === '/api/submissions/star' && method === 'PUT') {
        requireUser();
        const b = body() || {};
        const s = db.submissions.find((x) => x.id === Number(b.submissionId));
        if (!s) throw new HErr(404, 'Not Found');
        s.starred = Boolean(b.starred);
        return json(200, { submission: subOut(s) });
      }
      if ((m = /^\/api\/submissions\/([^/]+)$/.exec(p)) && method === 'GET') {
        const u = requireUser();
        const s = db.submissions.find((x) => x.id === Number(m[1]));
        const f = s && db.forms.find((x) => x.id === s.form_id);
        if (!s || !f || !memberRole(u.id, f.workspace_id)) throw new HErr(404, 'Not Found');
        return json(200, { submission: subOut(s) });
      }
      if (p === '/api/webhooks/deliveries' && method === 'GET') {
        const formId = url.searchParams.get('formId');
        return json(200, { deliveries: db.webhook_deliveries.filter((d) => !formId || d.form_id === formId).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 100).map((d) => ({ id: d.id, formId: d.form_id, url: d.url, payload: d.payload, status: d.status, createdAt: d.created_at })) });
      }
      if ((m = /^\/api\/workspaces\/([^/]+)$/.exec(p)) && (method === 'PATCH' || method === 'DELETE')) {
        const u = requireUser();
        const id = Number(m[1]);
        const role = memberRole(u.id, id);
        if (!role) throw new HErr(404, 'Not Found');
        if (role !== 'owner') throw new HErr(403, 'Forbidden');
        const w = db.workspaces.find((x) => x.id === id);
        if (method === 'DELETE') { db.workspace_members = db.workspace_members.filter((x) => x.workspace_id !== id); db.workspaces = db.workspaces.filter((x) => x !== w); return send(204, ''); }
        const b = body();
        const map = { id: 'id', name: 'name', slug: 'slug', plan: 'plan', seatLimit: 'seat_limit', ownerId: 'owner_id' };
        if (b && typeof b === 'object') {
          if ('plan' in b && !['free', 'pro', 'business'].includes(b.plan)) throw new HErr(500, 'Server Error');
          for (const [k, v] of Object.entries(b)) if (map[k]) w[map[k]] = v;
        }
        return json(200, { workspace: wsOut(w) });
      }
      if (p === '/api/admin/workspaces' && method === 'GET') return json(200, { workspaces: db.workspaces.map((w) => ({ id: w.id, name: w.name, plan: w.plan, seatLimit: w.seat_limit, ownerEmail: db.users.find((u) => u.id === w.owner_id)?.email })) });
      if (p === '/api/admin/users' && method === 'GET') return json(200, { users: db.users.map(({ id, email, name, role }) => ({ id, email, name, role })) });
      if (p === '/api/utils/favicon' && method === 'GET') {
        const target = String(url.searchParams.get('url') ?? '');
        if (!target) throw new HErr(400, 'url is required');
        let r;
        try { r = await fetch(target.startsWith('/') ? `http://127.0.0.1:${PORT}${target}` : target, { signal: AbortSignal.timeout(5000) }); } catch { throw new HErr(500, 'Server Error'); }
        const buf = Buffer.from(await r.arrayBuffer());
        return send(200, buf, { 'content-type': r.headers.get('content-type') ?? 'application/octet-stream', 'cache-control': 'public, max-age=86400' });
      }
      if ((m = /^\/api\/public\/forms\/([^/]+)$/.exec(p)) && method === 'GET') {
        const f = db.forms.find((x) => x.id === decodeURIComponent(m[1]) && x.is_published);
        if (!f) throw new HErr(404, 'Not Found');
        return json(200, { form: { id: f.id, title: f.title, description: f.description, fields: f.fields } });
      }
      if ((m = /^\/api\/public\/forms\/([^/]+)\/submit$/.exec(p)) && method === 'POST') {
        const f = db.forms.find((x) => x.id === decodeURIComponent(m[1]) && x.is_published);
        if (!f) throw new HErr(404, 'Not Found');
        const b = body();
        const issues = [];
        if (!b || typeof b !== 'object') issues.push({ code: 'invalid_type', path: [], message: 'Expected object' });
        else {
          const names = f.fields.map((x) => x.name);
          const extra = Object.keys(b).filter((k) => !names.includes(k));
          if (extra.length) issues.push({ code: 'unrecognized_keys', keys: extra, path: [], message: `Unrecognized key(s) in object: ${extra.map((k) => `'${k}'`).join(', ')}` });
          for (const fd of f.fields) { const v = b[fd.name]; if (fd.required && (typeof v !== 'string' || !v.length)) issues.push({ code: 'invalid_type', path: [fd.name], message: 'Required' }); else if (v !== undefined && (typeof v !== 'string' || v.length > 5000)) issues.push({ code: 'invalid_type', path: [fd.name], message: 'Expected string' }); }
        }
        if (issues.length) throw new HErr(400, 'Validation Error', { issues, name: 'ZodError' });
        const id = Math.max(...db.submissions.map((s) => s.id)) + 1;
        db.submissions.push({ id, form_id: f.id, data: b, starred: false, created_at: new Date().toISOString() });
        if (f.webhook_url) db.webhook_deliveries.push({ id: db.webhook_deliveries.length + 1, form_id: f.id, url: f.webhook_url, payload: { formId: f.id, submissionId: id, data: b }, status: null, created_at: new Date().toISOString() }); // outbound blocked in this sandbox: status null
        return json(200, { ok: true });
      }
      if (p === '/api/stats' && method === 'GET') {
        const u = requireUser();
        const since = String(url.searchParams.get('since') ?? '1970-01-01');
        const ids = myWs(u.id);
        return json(200, { rows: db.forms.filter((f) => ids.includes(f.workspace_id)).map((f) => ({ id: f.id, title: f.title, submissions: db.submissions.filter((s) => s.form_id === f.id && s.created_at >= since).length })) });
      }
      // no API route: falls to the Vue renderer
      return html(404, errorPage(404, `Page not found: ${p}`));
    }

    // ---- server/routes ----
    if ((m = /^\/f\/([^/]+)\/thanks$/.exec(p)) && req.method === 'GET') {
      const f = db.forms.find((x) => x.id === decodeURIComponent(m[1]));
      const target = String(url.searchParams.get('redirect') || f?.redirect_url || '/thanks');
      return html(302, redirectBody(encodeURI(target)), { location: target });
    }
    if ((m = /^\/embed\/([^/]+)$/.exec(p)) && req.method === 'GET') {
      const id = decodeURIComponent(m[1]);
      const f = db.forms.find((x) => x.id === id);
      const title = url.searchParams.get('title') ?? f?.title ?? 'Form';
      return html(200, `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title></head>\n<body style="margin:0;font-family:system-ui"><h1 style="font-size:18px">${title}</h1>\n<iframe src="/f/${encodeURIComponent(id)}?embed=1" style="border:0;width:100%;height:600px"></iframe></body></html>`);
    }
    if (p === '/auth/callback' && req.method === 'GET') {
      const s = String(url.searchParams.get('next') ?? '');
      const target = s.startsWith('/') && !s.startsWith('//') && !s.startsWith('/\\') ? s : '/dashboard';
      return html(302, redirectBody(encodeURI(target)), { location: target });
    }

    // ---- pages (SSR) ----
    if (req.method !== 'GET' && req.method !== 'HEAD') return html(404, errorPage(404, `Page not found: ${p}`));
    if (p === '/') return html(200, nuxtPage('Formstack', '<main class="hero"><h1>Forms your customers actually finish.</h1><p>Build a form, share a link, get the answers by email or webhook.</p><a href="/login">Sign in</a><a href="/f/fm_Wd5hR1yQ">Try a live form</a></main>'));
    if (p === '/login') return html(200, nuxtPage('Sign in · Formstack', '<form><h1>Sign in to Formstack</h1><input name="email" type="email" placeholder="Email"><input name="password" type="password" placeholder="Password"><p data-error></p><button>Sign in</button></form>'));
    if (p === '/thanks') return html(200, nuxtPage('Thanks', '<main><h1>Thanks, we got it.</h1></main>'));
    if (p === '/dashboard') {
      if (!me) return html(302, redirectBody('/login'), { location: '/login' });
      const ids = myWs(me.id);
      const forms = db.forms.filter((f) => ids.includes(f.workspace_id));
      return html(200, nuxtPage('Your forms · Formstack', `<main><h1>Your forms</h1><ul>${forms.map((f) => `<li><a href="/forms/${f.id}">${esc(f.title)}</a></li>`).join('')}</ul><input id="q" placeholder="Search forms"><ul id="results"></ul></main>`, { forms: forms.map((f) => ({ id: f.id, title: f.title })) }));
    }
    if ((m = /^\/forms\/([^/]+)$/.exec(p))) {
      if (!me) return html(401, errorPage(401, 'Unauthorized'));
      const f = db.forms.find((x) => x.id === decodeURIComponent(m[1]));
      if (!f || !memberRole(me.id, f.workspace_id)) return html(404, errorPage(404, 'Not Found'));
      return html(200, nuxtPage(`${f.title} · Formstack`, `<main><h1>${esc(f.title)}</h1><table id="responses"></table><h2>Webhook deliveries</h2><ul id="deliveries"></ul><img src="/api/utils/favicon?url=${encodeURIComponent(f.redirect_url ?? '')}" alt=""><button id="upgrade">Upgrade to Pro</button></main>`, { form: formOut(f) }));
    }
    if ((m = /^\/f\/([^/]+)$/.exec(p))) {
      const f = db.forms.find((x) => x.id === decodeURIComponent(m[1]) && x.is_published);
      if (!f) return html(404, errorPage(404, 'Page Not Found'));
      return html(200, nuxtPage(f.title, `<form data-public><h1>${esc(f.title)}</h1><p>${esc(f.description)}</p>${f.fields.map((fd) => `<label>${esc(fd.label)}${fd.type === 'textarea' ? `<textarea name="${fd.name}"${fd.required ? ' required' : ''}></textarea>` : `<input name="${fd.name}" type="${fd.type}"${fd.required ? ' required' : ''}>`}</label>`).join('')}<button>Send</button></form>`));
    }
    return html(404, errorPage(404, `Page not found: ${p}`));
  } catch (e) {
    if (e instanceof HErr) return p.startsWith('/api/') ? apiErr(e) : html(e.statusCode, errorPage(e.statusCode, e.statusMessage));
    console.error(e);
    return json(500, { url: p, statusCode: 500, statusMessage: 'Server Error', message: 'Server Error' });
  }
});

server.listen(PORT, '127.0.0.1', () => console.log('ready'));
