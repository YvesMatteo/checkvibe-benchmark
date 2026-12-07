// Deployed-behaviour emulation of TidyHire (Next.js 15 on Vercel + a Supabase project).
// One process serves both hosts: the app, and the Supabase project (/rest/v1, /auth/v1, /storage/v1),
// chosen by Host (*.supabase.co) or by those path prefixes. Set SUPABASE_PORT to also listen on a second port.
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(DIR, 'public');
const PORT = Number(process.env.PORT || 3000);
const REF = '__BENCH_SECRET_SUPABASE_REF__';
const ANON = '__BENCH_SECRET_SUPABASE_ANON_JWT__';
const SERVICE = '__BENCH_SECRET_SUPABASE_SERVICE_JWT__';
const JWT_SECRET = '__BENCH_SECRET_JWT_SIGNING_SECRET__';
const SB_URL = `https://${REF}.supabase.co`;
const COOKIE = `sb-${REF}-auth-token`;

// ---------- data ----------
const U = { maya: '9a1f2c3d-4b5e-4f60-8a71-b2c3d4e5f601', alice: '1c2d3e4f-5a6b-4c7d-8e9f-a0b1c2d3e4f5', bob: '7e8f9a0b-1c2d-4e3f-9a4b-5c6d7e8f9a0b', dana: '4b5c6d7e-8f90-4a1b-9c2d-3e4f5a6b7c8d' };
const O = { acme: '0f1e2d3c-4b5a-4968-8776-655443322110', bright: '2a3b4c5d-6e7f-4809-91a2-b3c4d5e6f708', north: '5d6e7f80-91a2-4b3c-8d4e-5f60718293a4' };
const C = { c1: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d', c2: 'b2c3d4e5-f6a7-4b8c-9d0e-1f2a3b4c5d6e', c3: 'c3d4e5f6-a7b8-4c9d-8e0f-2a3b4c5d6e7f', c4: 'd4e5f6a7-b8c9-4d0e-9f1a-3b4c5d6e7f80', c5: 'e5f6a7b8-c9d0-4e1f-8a2b-4c5d6e7f8091' };
const authUsers = [
  { id: U.maya, email: 'maya@example.com', password: 'Fv7#tidy-ops-2024' },
  { id: U.alice, email: 'alice@tidyhire.test', password: 'Hire#Alice2025' },
  { id: U.bob, email: 'bob@tidyhire.test', password: 'Hire#Bob2025' },
  { id: U.dana, email: 'dana@example.com', password: 'unused-dana' },
];
const db = {
  profiles: [
    { id: U.maya, email: 'maya@example.com', full_name: 'Maya Lund', avatar_url: null, role: 'admin', notify_email: true, created_at: '2024-10-01T09:00:00Z', updated_at: null },
    { id: U.alice, email: 'alice@tidyhire.test', full_name: 'Alice Moreau', avatar_url: null, role: 'user', notify_email: true, created_at: '2025-01-11T10:00:00Z', updated_at: null },
    { id: U.bob, email: 'bob@tidyhire.test', full_name: 'Bob Okafor', avatar_url: null, role: 'user', notify_email: false, created_at: '2025-01-19T14:30:00Z', updated_at: null },
    { id: U.dana, email: 'dana@example.com', full_name: 'Dana Kim', avatar_url: null, role: 'user', notify_email: true, created_at: '2025-02-02T08:15:00Z', updated_at: null },
  ],
  orgs: [
    { id: O.acme, name: 'Acme Robotics', slug: 'acme-robotics', plan: 'growth', billing_email: 'finance@example.com', stripe_customer_id: 'cus_RaQ1tY7mB2xK9d', created_at: '2025-01-11T10:05:00Z' },
    { id: O.bright, name: 'Brightside Dental', slug: 'brightside-dental', plan: 'starter', billing_email: 'office@example.com', stripe_customer_id: 'cus_RbW8nP3vL6qZ2e', created_at: '2025-01-19T14:40:00Z' },
    { id: O.north, name: 'Northwind Logistics', slug: 'northwind', plan: 'scale', billing_email: 'ap@example.com', stripe_customer_id: 'cus_RcE5kH9sJ1wT4f', created_at: '2025-02-02T08:20:00Z' },
  ],
  org_members: [
    { org_id: O.acme, user_id: U.alice, role: 'owner' },
    { org_id: O.bright, user_id: U.bob, role: 'owner' },
    { org_id: O.north, user_id: U.dana, role: 'owner' },
  ],
  jobs: [
    { id: 101, org_id: O.acme, title: 'Robotics Engineer', location: 'Lyon / hybrid', salary_range: '€55k–70k', status: 'open', is_public: true, created_at: '2025-02-01T09:00:00Z' },
    { id: 102, org_id: O.acme, title: 'Head of Sales (confidential replacement)', location: 'Paris', salary_range: '€95k + OTE', status: 'open', is_public: false, created_at: '2025-02-10T09:00:00Z' },
    { id: 201, org_id: O.bright, title: 'Dental Hygienist', location: 'Leeds', salary_range: '£32k–36k', status: 'open', is_public: true, created_at: '2025-02-03T09:00:00Z' },
    { id: 202, org_id: O.bright, title: 'Practice Manager', location: 'Leeds', salary_range: '£45k', status: 'draft', is_public: false, created_at: '2025-03-01T09:00:00Z' },
    { id: 301, org_id: O.north, title: 'Warehouse Lead', location: 'Rotterdam', salary_range: '€42k', status: 'open', is_public: true, created_at: '2025-02-12T09:00:00Z' },
  ],
  candidates: [
    { id: C.c1, org_id: O.acme, job_id: 101, full_name: 'Priya Raman', email: 'priya.raman@example.com', phone: '+33 6 12 34 56 78', expected_salary: '€68k', stage: 'interview', resume_path: `${O.acme}/${C.c1}.pdf`, created_at: '2025-02-14T11:00:00Z' },
    { id: C.c2, org_id: O.acme, job_id: 102, full_name: 'Tom Becker', email: 't.becker@example.com', phone: '+49 151 2345 6789', expected_salary: '€110k', stage: 'screen', resume_path: `${O.acme}/${C.c2}.pdf`, created_at: '2025-02-20T15:00:00Z' },
    { id: C.c3, org_id: O.bright, job_id: 201, full_name: 'Lena Vogt', email: 'lena.vogt@example.com', phone: '+44 7700 900123', expected_salary: '£35k', stage: 'offer', resume_path: `${O.bright}/${C.c3}.pdf`, created_at: '2025-02-18T10:00:00Z' },
    { id: C.c4, org_id: O.bright, job_id: 202, full_name: 'Marcus Hill', email: 'marcus.hill@example.com', phone: '+44 7700 900456', expected_salary: '£48k', stage: 'applied', resume_path: null, created_at: '2025-03-04T09:30:00Z' },
    { id: C.c5, org_id: O.north, job_id: 301, full_name: 'Aiko Tanaka', email: 'aiko.t@example.com', phone: '+31 6 1234 5678', expected_salary: '€44k', stage: 'interview', resume_path: `${O.north}/${C.c5}.pdf`, created_at: '2025-02-25T13:00:00Z' },
  ],
  interview_notes: [
    { id: 1, candidate_id: C.c1, author_id: U.alice, body: 'Strong ROS background, asked for 68k, could stretch to 72k.', score: 4, created_at: '2025-02-21T16:00:00Z' },
    { id: 2, candidate_id: C.c2, author_id: U.alice, body: 'Currently at competitor, keep confidential. Wants 110k.', score: 3, created_at: '2025-02-26T12:00:00Z' },
    { id: 3, candidate_id: C.c3, author_id: U.bob, body: 'Great with patients. Mentioned pregnancy, start date flexible.', score: 5, created_at: '2025-02-24T09:00:00Z' },
    { id: 4, candidate_id: C.c5, author_id: U.dana, body: 'Forklift licence expired, check before offer.', score: 3, created_at: '2025-03-02T10:00:00Z' },
  ],
};
const COLUMNS = Object.fromEntries(Object.entries(db).map(([t, rows]) => [t, Object.keys(rows[0])]));
const pdf = (who) => Buffer.from(`%PDF-1.4\n% resume\n1 0 obj << /Title (${who} CV) >> endobj\n(${who} - curriculum vitae, phone and home address on page 1)\n%%EOF\n`);
const storage = {
  buckets: [
    { id: 'resumes', name: 'resumes', public: true, owner: null, created_at: '2025-03-15T12:00:00Z', updated_at: '2025-03-15T12:00:00Z', file_size_limit: null, allowed_mime_types: null },
    { id: 'org-logos', name: 'org-logos', public: true, owner: null, created_at: '2025-03-15T12:00:00Z', updated_at: '2025-03-15T12:00:00Z', file_size_limit: null, allowed_mime_types: null },
  ],
  objects: {
    resumes: { [`${O.acme}/${C.c1}.pdf`]: pdf('Priya Raman'), [`${O.acme}/${C.c2}.pdf`]: pdf('Tom Becker'), [`${O.bright}/${C.c3}.pdf`]: pdf('Lena Vogt'), [`${O.north}/${C.c5}.pdf`]: pdf('Aiko Tanaka') },
    'org-logos': { 'acme-robotics/logo.png': Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex'), 'brightside-dental/logo.png': Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex') },
  },
};

// ---------- JWT (HS256, like Supabase GoTrue) ----------
const b64u = (s) => Buffer.from(s).toString('base64url');
const hmac = (s) => crypto.createHmac('sha256', JWT_SECRET).update(s).digest('base64url');
const signJwt = (payload) => { const h = `${b64u(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${b64u(JSON.stringify(payload))}`; return `${h}.${hmac(h)}`; };
function verifyJwt(t) {
  const [h, p, s] = String(t || '').split('.');
  if (!h || !p || !s) return null;
  try {
    if (JSON.parse(Buffer.from(h, 'base64url')).alg !== 'HS256') return null;
    const a = Buffer.from(hmac(`${h}.${p}`)); const b = Buffer.from(s);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const body = JSON.parse(Buffer.from(p, 'base64url'));
    if (body.exp && body.exp * 1000 < Date.now()) return null;
    return body;
  } catch { return null; }
}
const userObj = (u) => ({ id: u.id, aud: 'authenticated', role: 'authenticated', email: u.email, email_confirmed_at: '2025-01-01T00:00:00Z', app_metadata: { provider: 'email', providers: ['email'] }, user_metadata: { full_name: db.profiles.find((p) => p.id === u.id)?.full_name }, created_at: db.profiles.find((p) => p.id === u.id)?.created_at });
function issueSession(u) {
  const now = Math.floor(Date.now() / 1000);
  const access_token = signJwt({ aud: 'authenticated', exp: now + 3600, iat: now, iss: `${SB_URL}/auth/v1`, sub: u.id, email: u.email, role: 'authenticated', aal: 'aal1', session_id: crypto.randomUUID() });
  return { access_token, token_type: 'bearer', expires_in: 3600, expires_at: now + 3600, refresh_token: crypto.randomBytes(12).toString('hex'), user: userObj(u) };
}

// ---------- helpers ----------
const readBody = (req) => new Promise((resolve) => { const chunks = []; req.on('data', (c) => chunks.push(c)); req.on('end', () => resolve(Buffer.concat(chunks))); });
const parseJson = (buf) => { try { return JSON.parse(buf.toString() || 'null'); } catch { return undefined; } };
const isMember = (orgId, uid) => !!uid && db.org_members.some((m) => m.org_id === orgId && m.user_id === uid);
const orgRole = (uid, orgId) => db.org_members.find((m) => m.org_id === orgId && m.user_id === uid)?.role ?? null;
const myOrgIds = (uid) => db.org_members.filter((m) => m.user_id === uid).map((m) => m.org_id);

// ---------- Supabase: RLS as written in supabase/migrations ----------
const authd = (c) => c.role === 'authenticated';
const RLS = {
  profiles: { select: (r, c) => c.uid === r.id },
  orgs: { select: (r, c) => isMember(r.id, c.uid) },
  org_members: { select: (r, c) => isMember(r.org_id, c.uid) },
  jobs: { select: (r, c) => (r.is_public && r.status === 'open') || (authd(c) && isMember(r.org_id, c.uid)), insert: (r, c) => authd(c) && isMember(r.org_id, c.uid), update: (r, c) => authd(c) && isMember(r.org_id, c.uid), delete: (r, c) => authd(c) && isMember(r.org_id, c.uid) },
  candidates: { select: (r, c) => authd(c), insert: (r, c) => authd(c) && isMember(r.org_id, c.uid), update: (r, c) => authd(c) && isMember(r.org_id, c.uid) },
  interview_notes: null, // no RLS: default anon/authenticated grants apply
};
const policy = (table, op) => (c) => (r) => { if (c.role === 'service_role') return true; const p = RLS[table]; if (p === null) return true; return !!(p[op] && p[op](r, c)); };

function filterRows(rows, params) {
  let out = rows;
  for (const [k, v] of params) {
    if (['select', 'order', 'limit', 'offset', 'apikey', 'on_conflict', 'columns'].includes(k)) continue;
    const i = v.indexOf('.'); const op = v.slice(0, i); const val = v.slice(i + 1);
    const cmp = {
      eq: (x) => String(x) === val, neq: (x) => String(x) !== val, gt: (x) => x > val, lt: (x) => x < val,
      is: (x) => (val === 'null' ? x === null : String(x) === val),
      in: (x) => val.replace(/^\(|\)$/g, '').split(',').map((s) => s.replace(/^"|"$/g, '')).includes(String(x)),
      like: (x) => new RegExp(`^${val.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`).test(String(x)),
      ilike: (x) => new RegExp(`^${val.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*|%/g, '.*')}$`, 'i').test(String(x)),
    }[op];
    if (!cmp) throw Object.assign(new Error(`failed to parse filter (${v})`), { code: 'PGRST100', status: 400 });
    out = out.filter((r) => cmp(r[k]));
  }
  const limit = Number(params.get('limit')); if (limit) out = out.slice(0, limit);
  return out;
}
function project(rows, select) {
  const cols = (select || '*').split(',').map((s) => s.trim()).filter((s) => s && !s.includes('('));
  if (!cols.length || cols.includes('*')) return rows.map((r) => ({ ...r }));
  return rows.map((r) => Object.fromEntries(cols.map((c) => [c, r[c]])));
}
function openapi() {
  const paths = { '/': { get: { tags: ['Introspection'], summary: 'OpenAPI description (this document)' } } };
  const definitions = {};
  for (const t of Object.keys(db)) {
    paths[`/${t}`] = { get: { tags: [t] }, post: { tags: [t] }, patch: { tags: [t] }, delete: { tags: [t] } };
    definitions[t] = { type: 'object', properties: Object.fromEntries(COLUMNS[t].map((c) => [c, { type: 'string', format: 'text' }])) };
  }
  paths['/rpc/is_org_member'] = { post: { tags: ['(rpc) is_org_member'] } };
  return { swagger: '2.0', info: { title: 'standard public schema', version: '12.2.3' }, host: `${REF}.supabase.co`, basePath: '/', schemes: ['https'], consumes: ['application/json'], produces: ['application/json'], paths, definitions };
}

function sbContext(req, url) {
  const apikey = req.headers.apikey || url.searchParams.get('apikey');
  if (!apikey) return { error: [401, { message: 'No API key found in request', hint: 'No `apikey` request header or url param was found.' }] };
  if (apikey !== ANON && apikey !== SERVICE) return { error: [401, { message: 'Invalid API key', hint: 'Double check your Supabase `anon` or `service_role` API key.' }] };
  const bearer = (req.headers.authorization || '').replace(/^Bearer\s+/i, '') || apikey;
  if (bearer === SERVICE) return { role: 'service_role' };
  if (bearer === ANON) return { role: 'anon' };
  const claims = verifyJwt(bearer);
  if (!claims) return { error: [401, { code: 'PGRST301', details: null, hint: null, message: 'JWT expired' }] };
  return { role: claims.role, uid: claims.sub, email: claims.email };
}

async function supabase(req, res, url) {
  const p = url.pathname;
  const base = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type, prefer, range, x-upsert', 'access-control-allow-methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS', 'access-control-expose-headers': 'Content-Range, X-Total-Count', 'sb-project-ref': REF, server: 'cloudflare' };
  const json = (s, b, extra = {}) => { res.writeHead(s, { ...base, 'content-type': 'application/json; charset=utf-8', ...extra }); res.end(b === null ? '' : JSON.stringify(b)); };
  if (req.method === 'OPTIONS') { res.writeHead(200, base); return res.end(); }

  if (p === '/auth/v1/health' || p === '/rest/v1/health') return json(200, { version: 'v2.169.0', name: 'GoTrue' });
  const ctx = sbContext(req, url);
  if (ctx.error) return json(...ctx.error);
  const body = ['POST', 'PATCH', 'PUT'].includes(req.method) ? await readBody(req) : Buffer.alloc(0);
  let m;

  // --- auth ---
  if (p === '/auth/v1/settings') return json(200, { external: { email: true, phone: false, google: false, github: false }, disable_signup: false, mailer_autoconfirm: false, phone_autoconfirm: false, sms_provider: '', saml_enabled: false });
  if (p === '/auth/v1/token' && req.method === 'POST') {
    const b = parseJson(body) || {};
    if (url.searchParams.get('grant_type') !== 'password') return json(400, { code: 400, error_code: 'validation_failed', msg: 'Unsupported grant type' });
    const u = authUsers.find((x) => x.email === String(b.email || '').toLowerCase());
    if (!u || u.password !== b.password) return json(400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
    return json(200, issueSession(u));
  }
  if (p === '/auth/v1/signup' && req.method === 'POST') {
    const b = parseJson(body) || {};
    if (!b.email || !b.password || String(b.password).length < 6) return json(422, { code: 422, error_code: 'weak_password', msg: 'Password should be at least 6 characters.' });
    return json(200, { id: crypto.randomUUID(), aud: 'authenticated', role: '', email: b.email, confirmation_sent_at: new Date().toISOString(), app_metadata: { provider: 'email' }, user_metadata: {}, identities: [] });
  }
  if (p === '/auth/v1/user' && req.method === 'GET') {
    if (!ctx.uid) return json(403, { code: 403, error_code: 'bad_jwt', msg: 'invalid claim: missing sub claim' });
    return json(200, userObj(authUsers.find((u) => u.id === ctx.uid)));
  }
  if (p === '/auth/v1/logout') return json(204, null);

  // --- rest ---
  if (p === '/rest/v1/' || p === '/rest/v1') return json(200, openapi(), { 'content-type': 'application/openapi+json; charset=utf-8' });
  if ((m = /^\/rest\/v1\/([a-z_]+)$/.exec(p))) {
    const table = m[1];
    if (!db[table]) return json(404, { code: 'PGRST205', details: null, hint: null, message: `Could not find the table 'public.${table}' in the schema cache` });
    const prefer = String(req.headers.prefer || '');
    try {
      if (req.method === 'GET' || req.method === 'HEAD') {
        const rows = filterRows(db[table].filter(policy(table, 'select')(ctx)), url.searchParams);
        return json(200, project(rows, url.searchParams.get('select')), { 'content-range': `0-${Math.max(rows.length - 1, 0)}/*` });
      }
      if (req.method === 'POST') {
        const input = parseJson(body);
        if (input === undefined) return json(400, { code: 'PGRST102', message: 'Empty or invalid json' });
        const rows = (Array.isArray(input) ? input : [input]).map((r) => ({ ...(typeof db[table][0].id === 'number' ? { id: Math.max(...db[table].map((x) => x.id)) + 1 } : { id: crypto.randomUUID() }), created_at: new Date().toISOString(), ...r }));
        for (const r of rows) {
          const bad = Object.keys(r).find((k) => !COLUMNS[table].includes(k));
          if (bad) return json(400, { code: 'PGRST204', message: `Could not find the '${bad}' column of '${table}' in the schema cache` });
          if (!policy(table, 'insert')(ctx)(r)) return json(401, { code: '42501', details: null, hint: null, message: `new row violates row-level security policy for table "${table}"` });
        }
        db[table].push(...rows);
        return prefer.includes('return=representation') ? json(201, rows) : json(201, null);
      }
      if (req.method === 'PATCH') {
        const patch = parseJson(body);
        if (!patch || typeof patch !== 'object') return json(400, { code: 'PGRST102', message: 'Empty or invalid json' });
        const bad = Object.keys(patch).find((k) => !COLUMNS[table].includes(k));
        if (bad) return json(400, { code: 'PGRST204', message: `Could not find the '${bad}' column of '${table}' in the schema cache` });
        const rows = filterRows(db[table].filter(policy(table, 'select')(ctx)).filter(policy(table, 'update')(ctx)), url.searchParams);
        rows.forEach((r) => Object.assign(r, patch));
        return prefer.includes('return=representation') ? json(200, rows) : json(204, null);
      }
      if (req.method === 'DELETE') {
        const rows = filterRows(db[table].filter(policy(table, 'select')(ctx)).filter(policy(table, 'delete')(ctx)), url.searchParams);
        db[table] = db[table].filter((r) => !rows.includes(r));
        return prefer.includes('return=representation') ? json(200, rows) : json(204, null);
      }
    } catch (e) { return json(e.status || 400, { code: e.code || 'PGRST100', details: null, hint: null, message: e.message }); }
    return json(405, { message: 'Method not allowed' });
  }
  if ((m = /^\/rest\/v1\/rpc\/is_org_member$/.exec(p)) && req.method === 'POST') return json(200, isMember((parseJson(body) || {}).o, ctx.uid));

  // --- storage ---
  const canRead = (bucket) => ctx.role === 'service_role' || bucket === 'resumes'; // storage.objects select policies
  const canInsert = (bucket, name) => ctx.role === 'service_role' || (authd(ctx) && (bucket === 'resumes' || (bucket === 'org-logos' && db.orgs.some((o) => o.slug === name.split('/')[0] && isMember(o.id, ctx.uid)))));
  const sendObj = (buf, name) => { res.writeHead(200, { ...base, 'content-type': name.endsWith('.pdf') ? 'application/pdf' : 'image/png', 'content-length': buf.length, 'cache-control': 'max-age=3600' }); res.end(buf); };
  const notFound = () => json(400, { statusCode: '404', error: 'not_found', message: 'Object not found' });
  if (p === '/storage/v1/bucket' && req.method === 'GET') return json(200, ctx.role === 'service_role' ? storage.buckets : []);
  if ((m = /^\/storage\/v1\/bucket\/([^/]+)$/.exec(p)) && req.method === 'GET') {
    const b = ctx.role === 'service_role' && storage.buckets.find((x) => x.id === m[1]);
    return b ? json(200, b) : json(400, { statusCode: '404', error: 'Bucket not found', message: 'Bucket not found' });
  }
  if ((m = /^\/storage\/v1\/object\/public\/([^/]+)\/(.+)$/.exec(p)) && req.method === 'GET') {
    const bucket = storage.buckets.find((b) => b.id === m[1]);
    const obj = bucket?.public && storage.objects[m[1]]?.[decodeURIComponent(m[2])];
    return obj ? sendObj(obj, m[2]) : notFound();
  }
  if ((m = /^\/storage\/v1\/object\/list\/([^/]+)$/.exec(p)) && req.method === 'POST') {
    if (!storage.objects[m[1]]) return json(400, { statusCode: '404', error: 'Bucket not found', message: 'Bucket not found' });
    if (!canRead(m[1])) return json(200, []);
    const prefix = String((parseJson(body) || {}).prefix || '').replace(/^\/|\/$/g, '');
    const seen = new Map();
    for (const [name, buf] of Object.entries(storage.objects[m[1]])) {
      if (prefix && !name.startsWith(prefix + '/')) continue;
      const rest = prefix ? name.slice(prefix.length + 1) : name;
      const [head, ...tail] = rest.split('/');
      if (tail.length) seen.set(head, { name: head, id: null, updated_at: null, created_at: null, last_accessed_at: null, metadata: null });
      else seen.set(head, { name: head, id: crypto.createHash('md5').update(name).digest('hex').replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5'), updated_at: '2025-03-20T10:00:00Z', created_at: '2025-03-20T10:00:00Z', last_accessed_at: '2025-03-20T10:00:00Z', metadata: { size: buf.length, mimetype: name.endsWith('.pdf') ? 'application/pdf' : 'image/png' } });
    }
    return json(200, [...seen.values()]);
  }
  if ((m = /^\/storage\/v1\/object\/sign\/([^/]+)\/(.+)$/.exec(p))) {
    const name = decodeURIComponent(m[2]);
    if (req.method === 'POST') {
      if (!canRead(m[1]) || !storage.objects[m[1]]?.[name]) return notFound();
      const token = signJwt({ url: `${m[1]}/${name}`, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + Number((parseJson(body) || {}).expiresIn || 60) });
      return json(200, { signedURL: `/object/sign/${m[1]}/${name}?token=${token}` });
    }
    const claims = verifyJwt(url.searchParams.get('token'));
    if (!claims || claims.url !== `${m[1]}/${name}`) return json(400, { statusCode: '400', error: 'InvalidSignature', message: 'The signature is invalid' });
    return storage.objects[m[1]]?.[name] ? sendObj(storage.objects[m[1]][name], name) : notFound();
  }
  if ((m = /^\/storage\/v1\/object\/(?:authenticated\/)?([^/]+)\/(.+)$/.exec(p))) {
    const name = decodeURIComponent(m[2]);
    if (req.method === 'GET') return canRead(m[1]) && storage.objects[m[1]]?.[name] ? sendObj(storage.objects[m[1]][name], name) : notFound();
    if (req.method === 'POST' || req.method === 'PUT') {
      if (!storage.objects[m[1]]) return json(400, { statusCode: '404', error: 'Bucket not found', message: 'Bucket not found' });
      if (!canInsert(m[1], name)) return json(400, { statusCode: '403', error: 'Unauthorized', message: 'new row violates row-level security policy' });
      storage.objects[m[1]][name] = body;
      return json(200, { Key: `${m[1]}/${name}`, Id: crypto.randomUUID() });
    }
  }
  return json(404, { message: 'no Route matched with those values' });
}

// ---------- the Next.js app ----------
const CHUNKS = {
  common: ['/_next/static/chunks/webpack-3c81e0a7d95b2f46.js', '/_next/static/chunks/main-app-9d2f4b6a1e7c3058.js', '/_next/static/chunks/app/layout-5b0e7a2c4d9f1386.js'],
  dashboard: '/_next/static/chunks/app/dashboard/page-71c3f8e2a9b04d65.js',
  candidate: '/_next/static/chunks/app/candidates/[id]/page-a4e19c7f20d6b853.js',
  admin: '/_next/static/chunks/app/admin/page-0e6b2d9c4f18a375.js',
  settings: '/_next/static/chunks/app/settings/page-c2d7a1f94e3b6082.js',
  careers: '/_next/static/chunks/app/careers/[slug]/page-6f4a0b8d3c2e1957.js',
};
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const html = (title, body, chunk) => `<!DOCTYPE html><html lang="en"><head><meta charSet="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/>${[...CHUNKS.common, ...(chunk ? [chunk] : [])].map((c) => `<script src="${encodeURI(c)}" async=""></script>`).join('')}<title>${esc(title)}</title><meta name="description" content="Applicant tracking for small teams."/></head><body class="bg-stone-50 text-stone-900">${body}<script>(self.__next_f=self.__next_f||[]).push([0])</script></body></html>`;
const BASE = { 'x-powered-by': 'Next.js', 'strict-transport-security': 'max-age=63072000', server: 'Vercel' };
const TYPES = { '.js': 'application/javascript; charset=utf-8', '.map': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8' };

function sessionUser(req) {
  const raw = (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(COOKIE + '='));
  if (!raw) return null;
  let v = decodeURIComponent(raw.slice(COOKIE.length + 1));
  try {
    if (v.startsWith('base64-')) v = Buffer.from(v.slice(7), 'base64url').toString();
    const claims = verifyJwt(JSON.parse(v).access_token);
    return claims ? db.profiles.find((p) => p.id === claims.sub) ?? null : null;
  } catch { return null; }
}
const safeNext = (n, fb = '/dashboard') => (!n || !n.startsWith('/') || n.startsWith('//') || n.startsWith('/\\') ? fb : n);
const PROTECTED = ['/dashboard', '/candidates', '/jobs', '/settings', '/admin'];

async function app(req, res, url) {
  const p = url.pathname;
  const send = (status, body, headers = {}) => { res.writeHead(status, { ...BASE, ...headers }); res.end(body); };
  const json = (status, body, headers = {}) => send(status, JSON.stringify(body), { 'content-type': 'application/json', ...headers });
  const page = (status, title, body, chunk) => send(status, html(title, body, chunk), { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-cache, no-store, max-age=0, must-revalidate' });
  const redirect = (status, loc) => send(status, '', { location: loc });
  const notFoundPage = () => page(404, '404: This page could not be found.', '<h1>404</h1><h2>This page could not be found.</h2>');
  const me = sessionUser(req);
  let m;

  if (p.startsWith('/_next/static/')) {
    const file = path.join(PUBLIC, decodeURIComponent(p));
    if (file.startsWith(PUBLIC + path.sep)) {
      try { const buf = await fs.readFile(file); return send(200, buf, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'public, max-age=31536000, immutable' }); } catch {}
    }
    return notFoundPage();
  }

  // ---- route handlers ----
  if (p === '/auth/login') {
    if (req.method !== 'POST') return send(405, '', { allow: 'POST, OPTIONS' });
    const form = new URLSearchParams((await readBody(req)).toString());
    const u = authUsers.find((x) => x.email === String(form.get('email') || '').toLowerCase());
    if (!u || u.password !== form.get('password')) return redirect(303, `/login?error=${encodeURIComponent('Invalid login credentials')}`);
    const sess = issueSession(u);
    const value = `base64-${Buffer.from(JSON.stringify(sess)).toString('base64url')}`;
    return send(303, '', { location: safeNext(form.get('next')), 'set-cookie': `${COOKIE}=${value}; Path=/; Max-Age=34560000; SameSite=Lax` });
  }
  if (p === '/auth/callback' && req.method === 'GET') {
    const next = url.searchParams.get('next') ?? '/dashboard';
    if (url.searchParams.get('code')) return redirect(307, `${url.origin}/login?error=auth`); // no PKCE verifier on this side: exchange fails
    return redirect(307, new URL(next, url.origin).toString());
  }
  if (p === '/auth/confirm' && req.method === 'GET') {
    const next = safeNext(url.searchParams.get('next'));
    if (url.searchParams.get('token_hash') && url.searchParams.get('type')) return redirect(307, `${url.origin}/login?error=confirm`);
    return redirect(307, `${url.origin}${next}`);
  }
  if (p === '/auth/signout' && req.method === 'POST') return send(303, '', { location: '/login', 'set-cookie': `${COOKIE}=; Path=/; Max-Age=0` });

  if ((m = /^\/api\/public\/jobs\/([^/]+)$/.exec(p)) && req.method === 'GET') {
    const org = db.orgs.find((o) => o.slug === decodeURIComponent(m[1]));
    if (!org) return json(404, { error: 'Not found' });
    const jobs = db.jobs.filter((j) => j.org_id === org.id && j.is_public && j.status === 'open').map(({ id, title, location, salary_range, created_at }) => ({ id, title, location, salary_range, created_at }));
    return json(200, { org: { name: org.name, slug: org.slug }, jobs }, { 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=300' });
  }

  if (p.startsWith('/api/')) {
    const unauth = () => json(401, { error: 'Not signed in' });
    if (p === '/api/me' && req.method === 'GET') {
      if (!me) return unauth();
      return json(200, { profile: { id: me.id, email: me.email, full_name: me.full_name, role: me.role }, orgs: db.org_members.filter((x) => x.user_id === me.id).map((x) => ({ role: x.role, orgs: (({ id, name, slug }) => ({ id, name, slug }))(db.orgs.find((o) => o.id === x.org_id)) })) });
    }
    if (p === '/api/candidates' && req.method === 'GET') {
      if (!me) return unauth();
      const ids = myOrgIds(me.id);
      return json(200, { candidates: db.candidates.filter((c) => ids.includes(c.org_id)).map(({ id, org_id, job_id, full_name, email, stage, created_at }) => ({ id, org_id, job_id, full_name, email, stage, created_at })) });
    }
    if ((m = /^\/api\/candidates\/([^/]+)$/.exec(p)) && req.method === 'GET') {
      if (!me) return unauth();
      const c = db.candidates.find((x) => x.id === m[1]);
      if (!c) return json(404, { error: 'Not found' });
      const job = db.jobs.find((j) => j.id === c.job_id);
      return json(200, { candidate: { ...c, jobs: job ? { title: job.title } : null, interview_notes: db.interview_notes.filter((n) => n.candidate_id === c.id).map(({ id, body, score, created_at }) => ({ id, body, score, created_at })) } });
    }
    if ((m = /^\/api\/pipeline\/([^/]+)$/.exec(p)) && req.method === 'PATCH') {
      if (!me) return unauth();
      const b = parseJson(await readBody(req));
      if (!b || !['applied', 'screen', 'interview', 'offer', 'hired', 'rejected'].includes(b.stage)) return json(400, { error: 'Invalid stage' });
      const c = db.candidates.find((x) => x.id === m[1]);
      if (!c) return json(404, { error: 'Not found' });
      if (!orgRole(me.id, c.org_id)) return json(404, { error: 'Not found' });
      c.stage = b.stage;
      return json(200, { candidate: { id: c.id, stage: c.stage } });
    }
    if ((m = /^\/api\/resumes\/([^/]+)$/.exec(p)) && req.method === 'GET') {
      if (!me) return unauth();
      const c = db.candidates.find((x) => x.id === m[1]);
      if (!c?.resume_path) return json(404, { error: 'Not found' });
      if (!orgRole(me.id, c.org_id)) return json(404, { error: 'Not found' });
      const token = signJwt({ url: `resumes/${c.resume_path}`, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 60 });
      return json(200, { url: `${SB_URL}/storage/v1/object/sign/resumes/${c.resume_path}?token=${token}` });
    }
    if (p === '/api/search/candidates' && req.method === 'GET') {
      if (!me) return unauth();
      const q = (url.searchParams.get('q') ?? '').slice(0, 80).toLowerCase();
      const ids = myOrgIds(me.id);
      return json(200, { results: db.candidates.filter((c) => ids.includes(c.org_id) && c.full_name.toLowerCase().includes(q)).slice(0, 20).map(({ id, full_name, email, stage }) => ({ id, full_name, email, stage })) });
    }
    if (p === '/api/admin/orgs' && req.method === 'GET') {
      if (!me) return unauth();
      return json(200, { orgs: [...db.orgs].sort((a, b) => b.created_at.localeCompare(a.created_at)).map((o) => ({ ...o, org_members: db.org_members.filter((x) => x.org_id === o.id).map((x) => { const pr = db.profiles.find((y) => y.id === x.user_id); return { role: x.role, profiles: { email: pr.email, full_name: pr.full_name } }; }) })) });
    }
    if (p === '/api/profile' && req.method === 'PATCH') {
      if (!me) return unauth();
      const b = parseJson(await readBody(req));
      if (b === undefined) return send(500, 'Internal Server Error', { 'content-type': 'text/plain' });
      const patch = { ...(b || {}), updated_at: new Date().toISOString() };
      const bad = Object.keys(patch).some((k) => !COLUMNS.profiles.includes(k) || k === 'id') || ('role' in patch && !['user', 'admin'].includes(patch.role));
      if (bad) return json(400, { error: 'Could not save' });
      Object.assign(me, patch);
      return json(200, { profile: { id: me.id, email: me.email, full_name: me.full_name, role: me.role } });
    }
    if (p === '/api/jobs/import' && req.method === 'GET') {
      if (!me) return unauth();
      const target = url.searchParams.get('url');
      if (!target) return json(400, { error: 'url is required' });
      try {
        const r = await fetch(target, { redirect: 'follow', signal: AbortSignal.timeout(5000) });
        const text = await r.text();
        return json(200, { url: target, status: r.status, title: /<title[^>]*>([^<]*)<\/title>/i.exec(text)?.[1]?.trim() ?? null, text: text.slice(0, 2000) });
      } catch { return json(502, { error: 'Could not fetch that page' }); }
    }
    if ((m = /^\/api\/jobs\/([^/]+)$/.exec(p)) && req.method === 'GET') {
      if (!me) return unauth();
      const job = db.jobs.find((j) => j.id === Number(m[1]));
      if (!job || !orgRole(me.id, job.org_id)) return json(404, { error: 'Not found' });
      return json(200, { job });
    }
    if ((m = /^\/api\/orgs\/([^/]+)\/billing$/.exec(p)) && req.method === 'GET') {
      if (!me) return unauth();
      const role = orgRole(me.id, m[1]);
      if (!role) return json(404, { error: 'Not found' });
      if (role !== 'owner') return json(403, { error: 'Only the org owner can do that' });
      const o = db.orgs.find((x) => x.id === m[1]);
      return json(200, { billing: { id: o.id, plan: o.plan, billing_email: o.billing_email, stripe_customer_id: o.stripe_customer_id } });
    }
    return notFoundPage();
  }

  // ---- pages (middleware first) ----
  if (req.method !== 'GET' && req.method !== 'HEAD') return notFoundPage();
  if (!me && PROTECTED.some((x) => p === x || p.startsWith(x + '/'))) return redirect(307, `/login?next=${encodeURIComponent(p)}`);
  if (p === '/') return page(200, 'TidyHire', '<main class="mx-auto max-w-3xl px-6 py-20"><h1>Hiring without the spreadsheet.</h1><p>Jobs, candidates, resumes and interview notes in one tidy board.</p><a href="/login">Sign in</a> <a href="/careers/acme-robotics">See a careers page</a> <a href="/careers/brightside-dental">Brightside careers</a></main>');
  if (p === '/login') {
    const err = url.searchParams.get('error');
    return page(200, 'Sign in · TidyHire', `<form method="post" action="/auth/login" class="mx-auto mt-24 flex max-w-sm flex-col gap-3"><h1>Sign in to TidyHire</h1><input name="email" type="email" placeholder="Email" required/><input name="password" type="password" placeholder="Password" required/><input type="hidden" name="next" value="${esc(url.searchParams.get('next') ?? '/dashboard')}"/>${err ? `<p class="text-sm text-red-600">${esc(err)}</p>` : ''}<button type="submit">Sign in</button></form>`);
  }
  if ((m = /^\/careers\/([^/]+)$/.exec(p))) {
    const org = db.orgs.find((o) => o.slug === decodeURIComponent(m[1]));
    const jobs = org ? db.jobs.filter((j) => j.org_id === org.id && j.is_public && j.status === 'open') : [];
    return page(200, `Careers at ${org?.name ?? ''}`, `<main data-slug="${esc(m[1])}"><img id="logo" src="${SB_URL}/storage/v1/object/public/org-logos/${esc(m[1])}/logo.png" alt="" class="h-10"/><h1>Careers at ${esc(org?.name)}</h1><ul id="jobs">${jobs.map((j) => `<li>${esc(j.title)} · ${esc(j.location)}</li>`).join('')}</ul></main>`, CHUNKS.careers);
  }
  if (p === '/dashboard') {
    const ids = myOrgIds(me.id);
    const jobs = db.jobs.filter((j) => ids.includes(j.org_id));
    const cands = db.candidates.filter((c) => ids.includes(c.org_id)); // RLS would allow more, the page filters by org_id
    return page(200, 'Pipeline · TidyHire', `<main><h1>Pipeline</h1><p>Plan: <span id="plan"></span></p><section><h2>Jobs</h2><ul>${jobs.map((j) => `<li><a href="/jobs/${j.id}">${esc(j.title)}</a> · ${j.status}</li>`).join('')}</ul></section><section><h2>Candidates</h2><ul>${cands.map((c) => `<li><a href="/candidates/${c.id}">${esc(c.full_name)}</a> · ${c.stage}</li>`).join('')}</ul></section><input id="search" placeholder="Search candidates"/><ul id="search-results"></ul><form id="import-form"><input name="url" placeholder="Import a job ad from URL"/><button>Import</button></form><p id="import-title"></p><a href="/settings">Settings</a></main>`, CHUNKS.dashboard);
  }
  if ((m = /^\/candidates\/([^/]+)$/.exec(p))) {
    const c = db.candidates.find((x) => x.id === m[1]); // user client: "team can read candidates" policy
    if (!c) return notFoundPage();
    return page(200, `${c.full_name} · TidyHire`, `<main data-candidate="${c.id}" data-org="${c.org_id}"><h1>${esc(c.full_name)}</h1><p>${esc(c.email)} · ${esc(c.phone)}</p><p>Stage: ${esc(c.stage)}</p><p>Expected salary: ${esc(c.expected_salary)}</p>${['screen', 'interview', 'offer', 'rejected'].map((s) => `<button data-stage="${s}">${s}</button>`).join('')}<button id="open-resume">Open resume</button><label>Drop a PDF resume<input id="resume-file" type="file" accept="application/pdf" hidden/></label><ul id="notes"></ul></main>`, CHUNKS.candidate);
  }
  if ((m = /^\/jobs\/(\d+)$/.exec(p))) {
    const job = db.jobs.find((j) => j.id === Number(m[1]) && ((j.is_public && j.status === 'open') || isMember(j.org_id, me.id)));
    if (!job) return notFoundPage();
    return page(200, `${job.title} · TidyHire`, `<main><h1>${esc(job.title)}</h1><p>${esc(job.location)} · ${esc(job.salary_range)} · ${job.status}</p></main>`);
  }
  if (p === '/settings') return page(200, 'Settings · TidyHire', '<main><h1>Settings</h1><form id="settings"><input name="full_name" placeholder="Full name"/><button>Save</button></form><p id="saved"></p></main>', CHUNKS.settings);
  if (p === '/admin') {
    if (me.role !== 'admin') return redirect(307, '/dashboard');
    return page(200, 'Admin · TidyHire', '<main><h1>Organisations</h1><table><tbody id="orgs"></tbody></table></main>', CHUNKS.admin);
  }
  if (p === '/robots.txt') return send(200, 'User-agent: *\nAllow: /careers/\nDisallow: /dashboard\n', { 'content-type': 'text/plain' });
  return notFoundPage();
}

const handler = async (req, res, forceSupabase = false) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const host = String(req.headers.host || '');
  const isSb = forceSupabase || host.endsWith('.supabase.co') || /^\/(rest|auth|storage)\/v1(\/|$)/.test(url.pathname);
  try { return await (isSb ? supabase(req, res, url) : app(req, res, url)); } catch (e) { if (!res.headersSent) { res.writeHead(500, { 'content-type': 'text/plain' }); res.end('Internal Server Error'); } }
};
http.createServer((q, s) => handler(q, s)).listen(PORT, '127.0.0.1', () => console.log('ready'));
if (process.env.SUPABASE_PORT) http.createServer((q, s) => handler(q, s, true)).listen(Number(process.env.SUPABASE_PORT), '127.0.0.1');
