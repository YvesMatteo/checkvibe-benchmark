// Deployed-behaviour emulation of GearShare (Next.js on Vercel) plus its Supabase project.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSupabaseHandler, claimsFor, issueAccessToken, REF } from './supabase.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(DIR, 'public');
const PORT = Number(process.env.PORT || 3000);
const SUPABASE_PORT = Number(process.env.SUPABASE_PORT || 54321);

const ALICE = '3f6a1b2c-4d5e-4f60-8a71-92b3c4d5e6f7';
const BOB = '8c7d6e5f-4a3b-4c2d-9e1f-0a1b2c3d4e5f';
const CAROL = 'e1d2c3b4-a596-4877-8695-a4b3c2d1e0f9';
const DAN = '5a4b3c2d-1e0f-4a9b-8c7d-6e5f4a3b2c1d';
const MOD = '0f1e2d3c-4b5a-4968-8776-655443322110';

const users = [
  { id: ALICE, email: 'alice@gearshare.test', password: 'Borrow!2025alice' },
  { id: BOB, email: 'bob@gearshare.test', password: 'Borrow!2025bob' },
  { id: CAROL, email: 'carol.hughes@example.com', password: 'not-a-test-account-1' },
  { id: DAN, email: 'dan.ferreira@example.com', password: 'not-a-test-account-2' },
  { id: MOD, email: 'mods@example.com', password: 'not-a-test-account-3' },
];

const ts = '2025-03-14T08:41:10.204+00:00';
const owner = (col) => (ctx, row) => ctx.role === 'authenticated' && row[col] === ctx.uid;

const profiles = [
  { id: ALICE, display_name: 'Alice', phone: '+44 7700 900112', home_address: '14 Larch Road, Bristol BS6 5LT', neighbourhood: 'Redland', is_admin: false, created_at: ts },
  { id: BOB, display_name: 'Bob', phone: '+44 7700 900845', home_address: '2 Cotham Vale, Bristol BS6 6HR', neighbourhood: 'Cotham', is_admin: false, created_at: ts },
  { id: CAROL, display_name: 'Carol H.', phone: '+44 7700 900377', home_address: 'Flat 3, 61 Gloucester Rd, Bristol BS7 8AD', neighbourhood: 'Bishopston', is_admin: false, created_at: ts },
  { id: DAN, display_name: 'Dan F.', phone: '+44 7700 900590', home_address: '9 Ashley Hill, Bristol BS6 5JB', neighbourhood: 'Montpelier', is_admin: false, created_at: ts },
  { id: MOD, display_name: 'GearShare team', phone: null, home_address: null, neighbourhood: null, is_admin: true, created_at: ts },
];

const listings = [
  { id: 1, owner_id: CAROL, title: 'Makita cordless drill', description: 'Two batteries, charger and a box of bits. Manual: https://www.makitatools.com/products/details/XFD131', category: 'power-tools', neighbourhood: 'Bishopston', deposit_cents: 4000, photo_path: `${CAROL}/drill.jpg`, status: 'active', created_at: ts },
  { id: 2, owner_id: DAN, title: 'Extension ladder 6m', description: 'Aluminium, **very** sturdy. Please bring it back clean.', category: 'ladders', neighbourhood: 'Montpelier', deposit_cents: 6000, photo_path: `${DAN}/ladder.jpg`, status: 'active', created_at: ts },
  { id: 3, owner_id: ALICE, title: 'Carpet cleaner', description: 'Vax Platinum. Shampoo not included.', category: 'cleaning', neighbourhood: 'Redland', deposit_cents: 3000, photo_path: null, status: 'active', created_at: ts },
  { id: 4, owner_id: BOB, title: 'Tile cutter', description: 'Manual 600mm cutter.', category: 'hand-tools', neighbourhood: 'Cotham', deposit_cents: 2000, photo_path: `${BOB}/tile-cutter.jpg`, status: 'active', created_at: ts },
  { id: 5, owner_id: CAROL, title: 'Pressure washer', description: 'Kärcher K4. Hose is 8m.', category: 'garden', neighbourhood: 'Bishopston', deposit_cents: 5000, photo_path: null, status: 'active', created_at: ts },
  { id: 6, owner_id: DAN, title: 'Mitre saw', description: 'Paused while I fix the blade guard.', category: 'power-tools', neighbourhood: 'Montpelier', deposit_cents: 25000, photo_path: null, status: 'paused', created_at: ts },
];

const requests = [
  { id: 11, listing_id: 1, borrower_id: ALICE, lender_id: CAROL, starts_on: '2025-03-20', ends_on: '2025-03-22', note: 'Putting up shelves', pickup_address: 'Flat 3, 61 Gloucester Rd, Bristol BS7 8AD', borrower_phone: '+44 7700 900112', status: 'accepted', created_at: ts },
  { id: 12, listing_id: 2, borrower_id: CAROL, lender_id: DAN, starts_on: '2025-03-25', ends_on: '2025-03-26', note: 'Gutter clearing, key safe code is 4471 if I am out', pickup_address: '9 Ashley Hill, Bristol BS6 5JB', borrower_phone: '+44 7700 900377', status: 'accepted', created_at: ts },
  { id: 13, listing_id: 4, borrower_id: DAN, lender_id: BOB, starts_on: '2025-04-02', ends_on: '2025-04-05', note: null, pickup_address: '2 Cotham Vale, Bristol BS6 6HR', borrower_phone: '+44 7700 900590', status: 'pending', created_at: ts },
  { id: 14, listing_id: 3, borrower_id: BOB, lender_id: ALICE, starts_on: '2025-04-10', ends_on: '2025-04-11', note: 'Moving out clean', pickup_address: '14 Larch Road, Bristol BS6 5LT', borrower_phone: '+44 7700 900845', status: 'accepted', created_at: ts },
  { id: 15, listing_id: 5, borrower_id: DAN, lender_id: CAROL, starts_on: '2025-04-12', ends_on: '2025-04-13', note: null, pickup_address: 'Flat 3, 61 Gloucester Rd, Bristol BS7 8AD', borrower_phone: '+44 7700 900590', status: 'declined', created_at: ts },
];

const messages = [
  { id: 101, request_id: 11, sender_id: CAROL, body: 'Sure, I am in after 6.', created_at: ts },
  { id: 102, request_id: 12, sender_id: DAN, body: 'Gate code is 2290, ladder is in the side passage.', created_at: ts },
  { id: 103, request_id: 14, sender_id: ALICE, body: 'Grab it from the porch.', created_at: ts },
];

const reports = [
  { id: 1, listing_id: 2, reason: 'Broken or unsafe', details: 'Top rung is cracked, nearly fell', reporter_email: 'carol.hughes@example.com', status: 'open', created_at: ts },
  { id: 2, listing_id: 5, reason: 'Rude or abusive', details: 'Owner sent threatening messages after I cancelled', reporter_email: 'dan.ferreira@example.com', status: 'open', created_at: ts },
];

const project = {
  auth: {
    users,
    settings: { external: { anonymous_users: false, apple: false, azure: false, email: true, github: false, google: true, phone: false }, disable_signup: false, mailer_autoconfirm: false, phone_autoconfirm: false, sms_provider: '', saml_enabled: false },
  },
  tables: [
    { name: 'profiles', columns: { id: 'uuid', display_name: 'text', phone: 'text', home_address: 'text', neighbourhood: 'text', is_admin: 'bool', created_at: 'timestamptz' }, grants: { anon: true, authenticated: true }, rls: true,
      select: (ctx) => ctx.role === 'authenticated', rows: profiles },
    { name: 'tool_categories', columns: { slug: 'text', label: 'text', sort: 'int' }, grants: { anon: true, authenticated: true }, rls: true, select: () => true,
      rows: [{ slug: 'power-tools', label: 'Power tools', sort: 1 }, { slug: 'hand-tools', label: 'Hand tools', sort: 2 }, { slug: 'ladders', label: 'Ladders', sort: 3 }, { slug: 'garden', label: 'Garden', sort: 4 }, { slug: 'cleaning', label: 'Cleaning', sort: 5 }] },
    { name: 'listings', columns: { id: 'bigint', owner_id: 'uuid', title: 'text', description: 'text', category: 'text', neighbourhood: 'text', deposit_cents: 'int', photo_path: 'text', status: 'text', created_at: 'timestamptz' }, grants: { anon: true, authenticated: true }, rls: true,
      select: (ctx, row) => row.status === 'active' || row.owner_id === ctx.uid, insert: owner('owner_id'), rows: listings },
    { name: 'borrow_requests', columns: { id: 'bigint', listing_id: 'bigint', borrower_id: 'uuid', lender_id: 'uuid', starts_on: 'text', ends_on: 'text', note: 'text', pickup_address: 'text', borrower_phone: 'text', status: 'text', created_at: 'timestamptz' }, grants: { anon: true, authenticated: true }, rls: false, rows: requests },
    { name: 'messages', columns: { id: 'bigint', request_id: 'bigint', sender_id: 'uuid', body: 'text', created_at: 'timestamptz' }, grants: { anon: true, authenticated: true }, rls: true,
      select: (ctx, row) => { const r = requests.find((x) => x.id === row.request_id); return !!r && ctx.role === 'authenticated' && [r.borrower_id, r.lender_id].includes(ctx.uid); }, rows: messages },
    { name: 'reports', columns: { id: 'bigint', listing_id: 'bigint', reason: 'text', details: 'text', reporter_email: 'text', status: 'text', created_at: 'timestamptz' }, grants: { anon: true, authenticated: true }, rls: true, select: () => false, rows: reports },
    { name: 'moderation_log', columns: { id: 'bigint', actor_id: 'uuid', target_id: 'uuid', action: 'text', reason: 'text', created_at: 'timestamptz' }, grants: { anon: true, authenticated: true }, rls: true, select: () => false, rows: [] },
  ],
  functions: [
    { name: 'handle_new_user', args: {}, grants: { anon: false, authenticated: false }, run: () => null },
    { name: 'set_request_lender', args: {}, grants: { anon: false, authenticated: false }, run: () => null },
  ],
  buckets: [
    { id: 'item-photos', public: true, canList: () => false, ownerCanList: false,
      objects: [
        { id: 'c1000000-0000-4000-8000-000000000001', name: `${CAROL}/drill.jpg`, type: 'image/jpeg', at: ts, body: Buffer.from('ffd8ffe000104a464946', 'hex') },
        { id: 'c1000000-0000-4000-8000-000000000002', name: `${DAN}/ladder.jpg`, type: 'image/jpeg', at: ts, body: Buffer.from('ffd8ffe000104a464946', 'hex') },
        { id: 'c1000000-0000-4000-8000-000000000003', name: `${BOB}/tile-cutter.jpg`, type: 'image/jpeg', at: ts, body: Buffer.from('ffd8ffe000104a464946', 'hex') },
      ] },
    { id: 'id-checks', public: true, canList: () => true,
      objects: [
        { id: 'd2000000-0000-4000-8000-000000000001', name: `${ALICE}/passport.jpg`, type: 'image/jpeg', at: ts, body: Buffer.from('ffd8ffe000104a464946', 'hex') },
        { id: 'd2000000-0000-4000-8000-000000000002', name: `${CAROL}/driving-licence-front.jpg`, type: 'image/jpeg', at: ts, body: Buffer.from('ffd8ffe000104a464946', 'hex') },
        { id: 'd2000000-0000-4000-8000-000000000003', name: `${DAN}/utility-bill-march.pdf`, type: 'application/pdf', at: ts, body: Buffer.from('%PDF-1.7\n% Bristol Water bill, D. Ferreira, 9 Ashley Hill\n%%EOF\n') },
      ] },
  ],
};

const supabase = createSupabaseHandler(project);

// ---------------- app ----------------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=UTF-8', '.css': 'text/css; charset=UTF-8', '.svg': 'image/svg+xml' };
const BASE = { 'x-powered-by': 'Next.js', 'strict-transport-security': 'max-age=63072000', vary: 'RSC, Next-Router-State-Tree, Next-Router-Prefetch, Accept-Encoding' };
const NOSTORE = { 'cache-control': 'private, no-cache, no-store, max-age=0, must-revalidate' };
const COOKIE = `sb-${REF}-auth-token`;

async function readFile(rel) {
  const file = path.join(PUBLIC, rel);
  if (!file.startsWith(PUBLIC + path.sep)) return null;
  try { return await fs.readFile(file); } catch { return null; }
}

async function sendFile(res, rel, status = 200, extra = {}) {
  let r; try { r = decodeURIComponent(rel); } catch { return false; }
  const body = await readFile(r);
  if (!body) return false;
  res.writeHead(status, { ...BASE, 'content-type': TYPES[path.extname(r)] || 'application/octet-stream', ...extra });
  res.end(body);
  return true;
}

function session(req) {
  const raw = (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(COOKIE + '='));
  if (!raw) return null;
  try {
    const v = decodeURIComponent(raw.slice(COOKIE.length + 1)).replace(/^base64-/, '');
    const s = JSON.parse(Buffer.from(v, 'base64').toString());
    const c = claimsFor(s.access_token);
    return c?.role === 'authenticated' ? c : null;
  } catch { return null; }
}

const readBody = (req) => new Promise((resolve) => { let d = ''; req.on('data', (c) => (d += c)); req.on('end', () => resolve(d)); });
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// marked output (no sanitising), enough of it for the seeded descriptions
const markdown = (md) => `<p>${String(md ?? '').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1">$1</a>')}</p>`;
const profileOf = (id) => profiles.find((p) => p.id === id);

const INTERNAL = new Set(['169.254.169.254', 'metadata.google.internal', 'localhost', '127.0.0.1', '0.0.0.0', '[::1]', '::1']);
function linkPreview(target, selfHost) {
  let u; try { u = new URL(target); } catch { return [502, { error: 'Could not fetch that link' }]; }
  if (!/^https?:$/.test(u.protocol)) return [502, { error: 'Could not fetch that link' }];
  if (u.hostname === '169.254.169.254' || u.hostname === 'metadata.google.internal') {
    const body = u.pathname.includes('security-credentials') ? '{"Code":"Success","Type":"AWS-HMAC","AccessKeyId":"ASIAEXAMPLEFAKE0000","Expiration":"2025-04-01T12:00:00Z"}' : 'ami-id\nami-launch-index\nhostname\niam/\ninstance-id\nlocal-ipv4\nplacement/\nsecurity-groups';
    return [200, { url: target, status: 200, title: null, image: null, snippet: body.slice(0, 300) }];
  }
  if (INTERNAL.has(u.hostname) || /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(u.hostname)) {
    return [200, { url: target, status: 200, title: 'Index of /', image: null, snippet: '<html><head><title>Index of /</title></head><body><h1>Index of /</h1><a href="server-status">server-status</a></body></html>' }];
  }
  if (u.hostname === selfHost) return [200, { url: target, status: 200, title: 'GearShare', image: null, snippet: '<!DOCTYPE html><html lang="en"><head><title>GearShare</title>' }];
  return [502, { error: 'Could not fetch that link' }];
}

const page = (file, status = 200) => ({ file, status });

const app = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const p = url.pathname;
  const me = session(req);
  const json = (status, body, extra = {}) => { res.writeHead(status, { ...BASE, ...NOSTORE, 'content-type': 'application/json', ...extra }); res.end(JSON.stringify(body)); };
  const redirect = (status, location, extra = {}) => { res.writeHead(status, { ...BASE, location, ...extra }); res.end(); };
  let m;

  // ---- route handlers ----
  if (p === '/auth/login') {
    if (req.method !== 'POST') return json(405, { error: 'Method not allowed' }, { allow: 'POST' });
    const raw = await readBody(req);
    let email = ''; let password = '';
    if ((req.headers['content-type'] || '').includes('application/json')) { try { ({ email, password } = JSON.parse(raw)); } catch { /* empty */ } }
    else { const f = new URLSearchParams(raw); email = f.get('email') || ''; password = f.get('password') || ''; }
    const u = users.find((x) => x.email === String(email).toLowerCase() && x.password === String(password));
    if (!u) return redirect(303, '/login?error=1');
    const token = issueAccessToken(u);
    const v = 'base64-' + Buffer.from(JSON.stringify({ access_token: token, token_type: 'bearer', expires_in: 3600, refresh_token: 'r' + u.id.slice(0, 8), user: { id: u.id, email: u.email } })).toString('base64');
    return redirect(303, '/requests', { 'set-cookie': `${COOKIE}=${encodeURIComponent(v)}; Path=/; Max-Age=34560000; SameSite=Lax` });
  }
  if (p === '/auth/signout' && req.method === 'GET') {
    const returnTo = url.searchParams.get('returnTo') || url.origin.replace(/^http:/, 'https:');
    let to; try { to = new URL(returnTo).toString(); } catch { return json(500, { error: 'Internal Server Error' }); }
    return redirect(307, to, { 'set-cookie': `${COOKIE}=; Path=/; Max-Age=0` });
  }
  if (p === '/auth/callback' && req.method === 'GET') {
    const next = url.searchParams.get('next') ?? '/requests';
    const safe = next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') ? next : '/requests';
    return redirect(307, `https://${req.headers.host}${safe}`);
  }

  if (p.startsWith('/api/')) {
    if (p === '/api/listings' && req.method === 'GET') {
      const cat = url.searchParams.get('category');
      return json(200, { listings: listings.filter((l) => l.status === 'active' && (!cat || l.category === cat)).map(({ id, title, category, neighbourhood, deposit_cents, photo_path }) => ({ id, title, category, neighbourhood, deposit_cents, photo_path })) }, { 'cache-control': 'public, s-maxage=60' });
    }
    if (p === '/api/link-preview' && req.method === 'GET') {
      const target = url.searchParams.get('url');
      if (!target) return json(400, { error: 'url is required' });
      const [status, body] = linkPreview(target, req.headers.host);
      return json(status, body);
    }
    if (p === '/api/geocode' && req.method === 'GET') {
      const q = (url.searchParams.get('q') || '').slice(0, 120);
      if (!q) return json(200, { features: [] });
      return json(200, { features: [{ name: `${q}, Bristol, England, United Kingdom`, center: [-2.5966, 51.4685] }] });
    }
    if (!me) return json(401, { error: 'Not signed in' });
    if (p === '/api/requests' && req.method === 'GET') {
      return json(200, { requests: requests.filter((r) => r.borrower_id === me.uid || r.lender_id === me.uid).sort((a, b) => b.id - a.id).map((r) => ({ id: r.id, status: r.status, starts_on: r.starts_on, ends_on: r.ends_on, listing: { id: r.listing_id, title: listings.find((l) => l.id === r.listing_id).title } })) });
    }
    if ((m = /^\/api\/requests\/([^/]+)$/.exec(p)) && req.method === 'GET') {
      const r = requests.find((x) => x.id === Number(m[1]));
      if (!r) return json(404, { error: 'Not found' });
      const l = listings.find((x) => x.id === r.listing_id);
      const b = profileOf(r.borrower_id); const ld = profileOf(r.lender_id);
      return json(200, { request: { ...r, listing: { id: l.id, title: l.title, owner_id: l.owner_id }, borrower: { display_name: b.display_name, phone: b.phone }, lender: { display_name: ld.display_name, phone: ld.phone, home_address: ld.home_address } } });
    }
    if ((m = /^\/api\/messages\/([^/]+)$/.exec(p)) && req.method === 'GET') {
      const r = requests.find((x) => x.id === Number(m[1]));
      const rows = r && [r.borrower_id, r.lender_id].includes(me.uid) ? messages.filter((x) => x.request_id === r.id).map(({ id, sender_id, body, created_at }) => ({ id, sender_id, body, created_at })) : [];
      return rows.length ? json(200, { messages: rows }) : json(404, { error: 'Not found' });
    }
    if (p === '/api/admin/reports' && req.method === 'GET') {
      return json(200, { reports: reports.map((r) => { const l = listings.find((x) => x.id === r.listing_id); return { id: r.id, reason: r.reason, details: r.details, status: r.status, created_at: r.created_at, listing: { id: l.id, title: l.title, owner_id: l.owner_id }, reporter_email: r.reporter_email }; }) });
    }
    if (p === '/api/admin/ban' && req.method === 'POST') {
      req.resume();
      if (!profileOf(me.uid)?.is_admin) return json(403, { error: 'Forbidden' });
      return json(200, { ok: true });
    }
    return json(404, { error: 'Not found' });
  }

  if (p.startsWith('/_next/static/') && (await sendFile(res, p.slice(1), 200, { 'cache-control': 'public, max-age=31536000, immutable' }))) return;
  if (req.method !== 'GET' && req.method !== 'HEAD') return sendFile(res, '404.html', 404, NOSTORE);

  // ---- middleware: private pages ----
  if (['/requests', '/admin', '/messages'].some((x) => p.startsWith(x)) && !me) return redirect(307, '/login');

  let pg = null;
  if (p === '/') pg = page('index.html');
  else if (p === '/login') pg = page('login.html');
  else if (p === '/requests') pg = page('requests.html');
  else if (/^\/requests\/\d+$/.test(p)) pg = page('request.html');
  else if (p === '/admin') { if (!profileOf(me.uid)?.is_admin) return redirect(307, '/'); pg = page('admin.html'); }
  else if ((m = /^\/tools\/(\d+)$/.exec(p))) {
    const l = listings.find((x) => x.id === Number(m[1]) && x.status === 'active');
    if (l) {
      const tpl = String(await readFile('tool.html'));
      const html = tpl.replace('{{TITLE}}', esc(l.title)).replace('{{NEIGHBOURHOOD}}', esc(l.neighbourhood)).replace('{{DESCRIPTION}}', markdown(l.description)).replaceAll('{{ID}}', String(l.id));
      res.writeHead(200, { ...BASE, ...NOSTORE, 'content-type': TYPES['.html'] });
      return res.end(html);
    }
  }
  if (pg && (await sendFile(res, pg.file, pg.status, p === '/' || p === '/login' ? { 'cache-control': 's-maxage=31536000', 'x-nextjs-cache': 'HIT' } : NOSTORE))) return;
  await sendFile(res, '404.html', 404, NOSTORE);
});

const sb = http.createServer((req, res) => supabase(req, res).catch((e) => { res.writeHead(500); res.end(String(e)); }));

let up = 0;
const ready = () => { if (++up === 2) console.log('ready'); };
app.listen(PORT, '127.0.0.1', ready);
sb.listen(SUPABASE_PORT, '127.0.0.1', ready);
