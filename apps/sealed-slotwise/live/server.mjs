// Deployed-behaviour emulation of Slotwise (Next.js 15 on Vercel) plus its Supabase project.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSupabaseHandler, claimsFor, issueAccessToken, REF } from './supabase.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(DIR, 'public');
const PORT = Number(process.env.PORT || 3000);
const SUPABASE_PORT = Number(process.env.SUPABASE_PORT || 54321);

const ALICE = '2b6f0c1e-4d3a-4e8b-9f21-7c5d1a0e3b41';
const BOB = '8e3d1f20-6a7b-4c9d-8e1f-0a2b3c4d5e6f';
const CAROL = 'c4a9e2d1-0f3b-4a6c-b8d7-1e2f3a4b5c6d';

const users = [
  { id: ALICE, email: 'alice@slotwise.test', password: 'Slotwise!2025a' },
  { id: BOB, email: 'bob@slotwise.test', password: 'Slotwise!2025b' },
  { id: CAROL, email: 'hannah@example.com', password: 'not-a-test-account-1' },
];

const ts = '2025-04-02T08:15:31.204+00:00';
const GLOW = '5d1c7a3e-1111-4a2b-8c3d-000000000001';
const PEAK = '5d1c7a3e-1111-4a2b-8c3d-000000000002';
const NORTH = '5d1c7a3e-1111-4a2b-8c3d-000000000003';
const owner = (col) => (ctx, row) => ctx.role === 'authenticated' && row[col] === ctx.uid;

const businesses = [
  { id: GLOW, owner_id: ALICE, slug: 'glow-studio', name: 'Glow Studio', timezone: 'Europe/Berlin', logo_url: null, website: 'https://glowstudio-berlin.de', address: 'Kastanienallee 41, 10435 Berlin', vat_number: 'DE331209887', created_at: ts },
  { id: PEAK, owner_id: BOB, slug: 'peak-physio', name: 'Peak Physio', timezone: 'Europe/London', logo_url: null, website: 'https://peakphysio.co.uk', address: '18 Deansgate, Manchester M3 1AZ', vat_number: 'GB287441920', created_at: ts },
  { id: NORTH, owner_id: CAROL, slug: 'northside-coaching', name: 'Northside Coaching', timezone: 'America/Chicago', logo_url: null, website: null, address: null, vat_number: null, created_at: ts },
];
const services = [
  { id: '7a7a0001-0000-4000-9000-000000000001', business_id: GLOW, name: 'Cut & blow-dry', duration_min: 60, price_cents: 6500, is_published: true },
  { id: '7a7a0001-0000-4000-9000-000000000002', business_id: GLOW, name: 'Balayage', duration_min: 180, price_cents: 22000, is_published: true },
  { id: '7a7a0001-0000-4000-9000-000000000003', business_id: PEAK, name: 'Initial assessment', duration_min: 45, price_cents: 7000, is_published: true },
  { id: '7a7a0001-0000-4000-9000-000000000004', business_id: PEAK, name: 'Sports massage (draft)', duration_min: 30, price_cents: 4000, is_published: false },
  { id: '7a7a0001-0000-4000-9000-000000000005', business_id: NORTH, name: 'Career coaching session', duration_min: 60, price_cents: 15000, is_published: true },
];
const clients = [
  { id: 'cc000001-0000-4000-8000-000000000001', business_id: GLOW, full_name: 'Lena Hoffmann', email: 'lena.hoffmann@example.com', phone: '+49 151 2384 7719', date_of_birth: '1994-06-02', medical_notes: 'Allergic to PPD hair dye', marketing_opt_in: true, created_at: ts },
  { id: 'cc000001-0000-4000-8000-000000000002', business_id: PEAK, full_name: 'Tom Ashworth', email: 't.ashworth@example.com', phone: '+44 7700 900812', date_of_birth: '1981-11-23', medical_notes: 'ACL reconstruction left knee 2024, on warfarin', marketing_opt_in: false, created_at: ts },
  { id: 'cc000001-0000-4000-8000-000000000003', business_id: PEAK, full_name: 'Priya Raman', email: 'priya.raman@example.com', phone: '+44 7700 900455', date_of_birth: '1990-03-14', medical_notes: 'Pregnant (22 weeks), lower back pain', marketing_opt_in: true, created_at: ts },
  { id: 'cc000001-0000-4000-8000-000000000004', business_id: NORTH, full_name: 'Marcus Webb', email: 'mwebb@example.com', phone: '+1 312 555 0187', date_of_birth: null, medical_notes: 'Burnout, on leave until May', marketing_opt_in: false, created_at: ts },
];
const bookings = [
  { id: 'bb000001-0000-4000-8000-000000000001', ref: 'SW-10417', business_id: GLOW, service_id: services[0].id, client_id: clients[0].id, starts_at: '2025-04-14T09:00:00+00:00', customer_name: 'Lena Hoffmann', customer_email: 'lena.hoffmann@example.com', customer_phone: '+49 151 2384 7719', notes: 'Same as last time please', price_paid_cents: 6500, status: 'confirmed', created_at: ts },
  { id: 'bb000001-0000-4000-8000-000000000002', ref: 'SW-10418', business_id: PEAK, service_id: services[2].id, client_id: clients[1].id, starts_at: '2025-04-14T13:45:00+00:00', customer_name: 'Tom Ashworth', customer_email: 't.ashworth@example.com', customer_phone: '+44 7700 900812', notes: 'Knee still swelling after runs', price_paid_cents: 7000, status: 'confirmed', created_at: ts },
  { id: 'bb000001-0000-4000-8000-000000000003', ref: 'SW-10419', business_id: PEAK, service_id: services[2].id, client_id: clients[2].id, starts_at: '2025-04-15T10:30:00+00:00', customer_name: 'Priya Raman', customer_email: 'priya.raman@example.com', customer_phone: '+44 7700 900455', notes: null, price_paid_cents: 7000, status: 'confirmed', created_at: ts },
  { id: 'bb000001-0000-4000-8000-000000000004', ref: 'SW-10420', business_id: NORTH, service_id: services[4].id, client_id: clients[3].id, starts_at: '2025-04-15T16:00:00+00:00', customer_name: 'Marcus Webb', customer_email: 'mwebb@example.com', customer_phone: '+1 312 555 0187', notes: 'Want to talk about leaving my job', price_paid_cents: 15000, status: 'confirmed', created_at: ts },
  { id: 'bb000001-0000-4000-8000-000000000005', ref: 'SW-10421', business_id: GLOW, service_id: services[1].id, client_id: clients[0].id, starts_at: '2025-05-02T08:00:00+00:00', customer_name: 'Lena Hoffmann', customer_email: 'lena.hoffmann@example.com', customer_phone: '+49 151 2384 7719', notes: null, price_paid_cents: null, status: 'confirmed', created_at: ts },
];
const profiles = [
  { id: ALICE, full_name: 'Alice Brenner', plan: 'starter', role: 'owner', stripe_customer_id: 'cus_RqA8tYb2LmN4vX', created_at: ts },
  { id: BOB, full_name: 'Bob Okoye', plan: 'pro', role: 'owner', stripe_customer_id: 'cus_RqB1kPz7HsW3cE', created_at: ts },
  { id: CAROL, full_name: 'Hannah Lind', plan: 'pro', role: 'owner', stripe_customer_id: 'cus_RqC5nGd9JfT6uQ', created_at: ts },
];

const project = {
  auth: {
    users,
    settings: { external: { anonymous_users: false, apple: false, azure: false, bitbucket: false, discord: false, email: true, facebook: false, figma: false, github: false, gitlab: false, google: true, keycloak: false, kakao: false, linkedin_oidc: false, notion: false, phone: false, slack_oidc: false, spotify: false, twitch: false, twitter: false, workos: false, zoom: false }, disable_signup: false, mailer_autoconfirm: false, phone_autoconfirm: false, sms_provider: '', saml_enabled: false },
  },
  tables: [
    { name: 'profiles', columns: { id: 'uuid', full_name: 'text', plan: 'text', role: 'text', stripe_customer_id: 'text', created_at: 'timestamptz' }, grants: { anon: true, authenticated: true }, rls: true, select: owner('id'), rows: profiles },
    { name: 'businesses', columns: { id: 'uuid', owner_id: 'uuid', slug: 'text', name: 'text', timezone: 'text', logo_url: 'text', website: 'text', address: 'text', vat_number: 'text', created_at: 'timestamptz' }, grants: { anon: true, authenticated: true }, rls: true, select: () => true, insert: owner('owner_id'), rows: businesses },
    { name: 'services', columns: { id: 'uuid', business_id: 'uuid', name: 'text', duration_min: 'int', price_cents: 'int', is_published: 'bool' }, grants: { anon: true, authenticated: true }, rls: true, select: (ctx, row) => row.is_published === true, rows: services },
    { name: 'clients', columns: { id: 'uuid', business_id: 'uuid', full_name: 'text', email: 'text', phone: 'text', date_of_birth: 'text', medical_notes: 'text', marketing_opt_in: 'bool', created_at: 'timestamptz' }, grants: { anon: true, authenticated: true }, rls: false, rows: clients },
    { name: 'bookings', columns: { id: 'uuid', ref: 'text', business_id: 'uuid', service_id: 'uuid', client_id: 'uuid', starts_at: 'timestamptz', customer_name: 'text', customer_email: 'text', customer_phone: 'text', notes: 'text', price_paid_cents: 'int', status: 'text', created_at: 'timestamptz' }, grants: { anon: true, authenticated: true }, rls: true, select: () => true, rows: bookings },
  ],
  functions: [
    { name: 'get_available_slots', args: { p_service_id: 'uuid', p_day: 'text' }, grants: { anon: true, authenticated: true },
      run: (ctx, { p_service_id, p_day }) => {
        const svc = services.find((s) => s.id === p_service_id && s.is_published);
        if (!svc || !/^\d{4}-\d{2}-\d{2}$/.test(String(p_day))) return [];
        const out = [];
        for (let m = 9 * 60; m < 17 * 60; m += svc.duration_min) out.push({ starts_at: `${p_day}T${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}:00+00:00` });
        return out.filter((s) => !bookings.some((b) => b.service_id === svc.id && b.starts_at === s.starts_at));
      } },
    { name: 'get_dashboard_stats', args: { p_business_id: 'uuid' }, grants: { anon: true, authenticated: true },
      run: (ctx, { p_business_id }) => {
        const bk = bookings.filter((b) => b.business_id === p_business_id);
        const cl = clients.filter((c) => c.business_id === p_business_id);
        const visits = (c) => bookings.filter((b) => b.client_id === c.id).length;
        const top = cl.filter((c) => visits(c) > 0).sort((a, b) => visits(b) - visits(a)).slice(0, 5).map((c) => ({ full_name: c.full_name, email: c.email, phone: c.phone, visits: visits(c) }));
        return { revenue_cents: bk.reduce((s, b) => s + (b.price_paid_cents || 0), 0), bookings_count: bk.length, returning_clients: cl.filter((c) => visits(c) > 1).length, top_clients: top.length ? top : null };
      } },
    { name: 'handle_new_user', args: {}, grants: { anon: false, authenticated: false }, run: () => null },
  ],
  buckets: [
    { id: 'logos', public: true, canList: () => false, ownerCanList: true,
      objects: [{ id: 'f1000000-0000-4000-8000-000000000001', name: `${ALICE}/glow-logo.png`, type: 'image/png', at: ts, body: Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex') }] },
    { id: 'intake-forms', public: true, canList: () => true,
      objects: [
        { id: 'f2000000-0000-4000-8000-000000000001', name: `${PEAK}/1744612800000-intake-tom-ashworth.pdf`, type: 'application/pdf', at: ts, body: Buffer.from('%PDF-1.7\n% Physio intake: Tom Ashworth, DOB 1981-11-23, NHS no 485 777 3456, medications: warfarin 5mg\n%%EOF\n') },
        { id: 'f2000000-0000-4000-8000-000000000002', name: `${PEAK}/1744704000000-intake-priya-raman.pdf`, type: 'application/pdf', at: ts, body: Buffer.from('%PDF-1.7\n% Physio intake: Priya Raman, 22 weeks pregnant, GP: Dr. Ellis\n%%EOF\n') },
        { id: 'f2000000-0000-4000-8000-000000000003', name: `${NORTH}/1744732800000-coaching-questionnaire.pdf`, type: 'application/pdf', at: ts, body: Buffer.from('%PDF-1.7\n% Coaching questionnaire: Marcus Webb, salary 142k, considering resignation\n%%EOF\n') },
      ] },
  ],
};

const supabase = createSupabaseHandler(project);

// ---------------- app ----------------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=UTF-8', '.css': 'text/css; charset=UTF-8' };
const SECURITY = { 'x-frame-options': 'SAMEORIGIN', 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'strict-transport-security': 'max-age=31536000; includeSubDomains' };
const BASE = { 'x-powered-by': 'Next.js', ...SECURITY, vary: 'RSC, Next-Router-State-Tree, Next-Router-Prefetch, Accept-Encoding' };
const NOSTORE = { 'cache-control': 'private, no-cache, no-store, max-age=0, must-revalidate' };

async function sendFile(res, rel, status = 200, extra = {}) {
  let file; try { file = path.join(PUBLIC, decodeURIComponent(rel)); } catch { return false; }
  if (!file.startsWith(PUBLIC + path.sep)) return false;
  let body;
  try { body = await fs.readFile(file); } catch { return false; }
  res.writeHead(status, { ...BASE, 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', ...extra });
  res.end(body);
  return true;
}

function sessionFromCookie(req) {
  const name = `sb-${REF}-auth-token`;
  const raw = (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(name + '='));
  if (!raw) return null;
  try {
    const v = decodeURIComponent(raw.slice(name.length + 1)).replace(/^base64-/, '');
    const s = JSON.parse(Buffer.from(v, 'base64').toString());
    const c = claimsFor(s.access_token);
    return c?.role === 'authenticated' ? c : null;
  } catch { return null; }
}

// @supabase/ssr session cookie: base64- prefix + base64 of the session JSON, default options (Path=/, SameSite=Lax, not HttpOnly)
function sessionCookie(user, extra = 'SameSite=Lax') {
  const session = { access_token: issueAccessToken(user), token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'r' + Math.random().toString(36).slice(2, 14), user: { id: user.id, email: user.email, aud: 'authenticated', role: 'authenticated' } };
  return `sb-${REF}-auth-token=base64-${Buffer.from(JSON.stringify(session)).toString('base64')}; Path=/; Max-Age=34560000; ${extra}`;
}
function readForm(req) {
  return new Promise((resolve) => {
    let d = '';
    req.on('data', (c) => { d += c; if (d.length > 1e5) req.destroy(); });
    req.on('end', () => {
      if ((req.headers['content-type'] || '').includes('application/json')) { try { return resolve(JSON.parse(d)); } catch { return resolve({}); } }
      resolve(Object.fromEntries(new URLSearchParams(d)));
    });
  });
}

const readJson = (req) => new Promise((resolve) => { let d = ''; req.on('data', (c) => (d += c)); req.on('end', () => { try { resolve(JSON.parse(d)); } catch { resolve(undefined); } }); });
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

async function bookPage(res, slug) {
  const b = businesses.find((x) => x.slug === slug);
  if (!b) return false;
  const tpl = await fs.readFile(path.join(PUBLIC, 'book.html'), 'utf8');
  const svc = services.filter((s) => s.business_id === b.id && s.is_published).map((s) => `<option value="${s.id}">${esc(s.name)} (${s.duration_min} min, €${(s.price_cents / 100).toFixed(2)})</option>`).join('');
  const back = b.website ? `<a class="mt-8 block text-sm text-stone-500" href="/embed/done?return=${encodeURIComponent(b.website)}">Back to ${esc(b.name)}</a>` : '';
  res.writeHead(200, { ...BASE, 'content-type': TYPES['.html'], ...NOSTORE });
  res.end(tpl.replaceAll('{{name}}', esc(b.name)).replace('{{services}}', svc).replace('{{back}}', back));
  return true;
}

// src/app/dashboard/page.tsx renders on the server: the owner's business name, stats and last 20 bookings with receipt links.
async function dashboardPage(res, user) {
  const biz = businesses.find((b) => b.owner_id === user.uid);
  const stats = project.functions.find((f) => f.name === 'get_dashboard_stats').run(null, { p_business_id: biz?.id });
  const rows = bookings.filter((b) => b.business_id === biz?.id).sort((a, b) => b.starts_at.localeCompare(a.starts_at)).slice(0, 20)
    .map((b) => `<tr><td>${esc(b.ref)}</td><td>${esc(new Date(b.starts_at).toLocaleString('en-US'))}</td><td>${esc(b.customer_name)}</td><td>${esc(b.status)}</td><td><a href="/api/bookings/${esc(b.ref)}/receipt">Receipt</a></td></tr>`).join('');
  const tpl = await fs.readFile(path.join(PUBLIC, 'dashboard.html'), 'utf8');
  res.writeHead(200, { ...BASE, 'content-type': TYPES['.html'], ...NOSTORE });
  res.end(tpl.replace('{{name}}', esc(biz?.name ?? '')).replace('{{revenue}}', ((stats.revenue_cents ?? 0) / 100).toFixed(2)).replace('{{bookings}}', String(stats.bookings_count ?? 0)).replace('{{returning}}', String(stats.returning_clients ?? 0)).replace('{{rows}}', rows));
}

const app = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const p = url.pathname;
  const json = (status, body) => { res.writeHead(status, { ...BASE, 'content-type': 'application/json', ...NOSTORE }); res.end(JSON.stringify(body)); };
  const user = sessionFromCookie(req);
  let m;

  if (p === '/auth/callback') {
    const next = url.searchParams.get('next') ?? '/dashboard';
    const safe = next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') ? next : '/dashboard';
    res.writeHead(307, { ...BASE, location: new URL(safe, url).toString() });
    return res.end();
  }
  if (p === '/auth/login' && req.method === 'POST') {
    const body = await readForm(req);
    const u = users.find((x) => x.email === String(body.email || '').toLowerCase() && x.password === String(body.password || ''));
    if (!u) { res.writeHead(303, { ...BASE, location: new URL('/login?error=invalid', url).toString() }); return res.end(); }
    res.writeHead(303, { ...BASE, location: new URL('/dashboard', url).toString(), 'set-cookie': sessionCookie(u) });
    return res.end();
  }
  if (p === '/embed/done') {
    const to = url.searchParams.get('return') || '/';
    let loc; try { loc = new URL(to, url).toString(); } catch { loc = new URL('/', url).toString(); }
    res.writeHead(307, { ...BASE, location: loc });
    return res.end();
  }

  if (p.startsWith('/api/')) {
    if (p === '/api/health' && req.method === 'GET') return json(200, { ok: true, service: 'slotwise', version: '0.9.2' });
    if (!user) return json(401, { error: 'Unauthorized' });
    const mine = businesses.find((b) => b.owner_id === user.uid);
    if (p === '/api/bookings' && req.method === 'GET') {
      const rows = mine ? bookings.filter((b) => b.business_id === mine.id) : [];
      return json(200, { bookings: rows.map((b) => ({ ref: b.ref, starts_at: b.starts_at, status: b.status, customer_name: b.customer_name, customer_email: b.customer_email, services: { name: services.find((s) => s.id === b.service_id)?.name } })) });
    }
    if ((m = /^\/api\/bookings\/([^/]+)\/receipt$/.exec(p)) && req.method === 'GET') {
      const b = bookings.find((x) => x.ref === decodeURIComponent(m[1]));
      if (!b) return json(404, { error: 'Not found' });
      const s = services.find((x) => x.id === b.service_id);
      const biz = businesses.find((x) => x.id === b.business_id);
      return json(200, { receipt: { ref: b.ref, starts_at: b.starts_at, status: b.status, customer_name: b.customer_name, customer_email: b.customer_email, customer_phone: b.customer_phone, notes: b.notes, price_paid_cents: b.price_paid_cents, services: { name: s?.name, duration_min: s?.duration_min }, businesses: { name: biz.name, address: biz.address, vat_number: biz.vat_number } } });
    }
    if (p === '/api/profile') {
      const prof = profiles.find((x) => x.id === user.uid);
      if (req.method === 'GET') return json(200, { profile: prof });
      if (req.method === 'PATCH') {
        const body = await readJson(req);
        if (!body || typeof body !== 'object') return json(400, { error: 'Invalid JSON' });
        Object.assign(prof, body, { id: prof.id });
        return json(200, { profile: prof });
      }
    }
    return json(404, { error: 'Not found' });
  }

  if (p.startsWith('/_next/static/') && (await sendFile(res, p.slice(1), 200, { 'cache-control': 'public, max-age=31536000, immutable' }))) return;
  if (p.startsWith('/dashboard') && !user) {
    res.writeHead(307, { ...BASE, location: '/login' });
    return res.end();
  }
  if (req.method === 'GET' && (m = /^\/book\/([a-z0-9-]+)$/.exec(p)) && (await bookPage(res, m[1]))) return;
  if (req.method === 'GET' && p === '/dashboard') return dashboardPage(res, user);
  const PAGES = { '/': 'index.html', '/login': 'login.html' };
  if (PAGES[p] && req.method === 'GET' && (await sendFile(res, PAGES[p], 200, p === '/' ? { 'cache-control': 's-maxage=31536000', 'x-nextjs-cache': 'HIT' } : NOSTORE))) return;
  await sendFile(res, '404.html', 404, NOSTORE);
});

const sb = http.createServer((req, res) => supabase(req, res).catch((e) => { res.writeHead(500); res.end(String(e)); }));

let up = 0;
const ready = () => { if (++up === 2) console.log('ready'); };
app.listen(PORT, '127.0.0.1', ready);
sb.listen(SUPABASE_PORT, '127.0.0.1', ready);
