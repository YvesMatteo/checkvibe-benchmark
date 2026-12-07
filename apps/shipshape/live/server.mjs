// Deployed-behaviour emulation of Shipshape (Next.js 15 on Vercel) plus its Supabase project.
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSupabaseHandler, claimsFor, issueAccessToken, REF, SUPABASE_URL } from './supabase.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(DIR, 'public');
const PORT = Number(process.env.PORT || 3000);
const SUPABASE_PORT = Number(process.env.SUPABASE_PORT || 54321);

const ALICE = '4f8a2c1e-9b3d-4e7f-a6c5-1d2e3f4a5b6c';
const BOB = '8e7d6c5b-4a39-4281-b7c6-5d4e3f2a1b0c';
const ADMIN = 'c3b2a190-8f7e-4d6c-9b5a-4c3d2e1f0a9b';
const ts = '2025-03-18T14:22:10.000+00:00';

const users = [
  { id: ALICE, email: 'alice@shipshape.test', password: 'Shop!alice2025' },
  { id: BOB, email: 'bob@shipshape.test', password: 'Shop!bob2025' },
  { id: ADMIN, email: 'ops@example.com', password: 'never-shared-admin-pass' },
];
const own = (col) => (ctx, row) => ctx.role === 'authenticated' && row[col] === ctx.uid;

const products = [
  { id: '0a1b2c3d-1111-4aaa-8aaa-000000000001', slug: 'ridge-35-pack', name: 'Ridge 35 Pack', description_md: 'A **35 l** daypack with a ventilated back panel.\n\n- 1.1 kg\n- recycled nylon', price_cents: 14900, currency: 'EUR', weight_grams: 1100, image_path: 'ridge-35.webp', stock: 42, is_active: true, created_at: ts },
  { id: '0a1b2c3d-1111-4aaa-8aaa-000000000002', slug: 'stormline-shell', name: 'Stormline Shell', description_md: 'Three-layer waterproof shell. *Pit zips*, helmet hood.', price_cents: 27900, currency: 'EUR', weight_grams: 420, image_path: 'stormline.webp', stock: 17, is_active: true, created_at: ts },
  { id: '0a1b2c3d-1111-4aaa-8aaa-000000000003', slug: 'pocket-stove', name: 'Pocket Stove', description_md: 'Boils 1 l in 3:20. Fits in a mug.', price_cents: 5900, currency: 'EUR', weight_grams: 85, image_path: 'pocket-stove.webp', stock: 130, is_active: true, created_at: ts },
  { id: '0a1b2c3d-1111-4aaa-8aaa-000000000004', slug: 'summit-tent-prototype', name: 'Summit Tent (prototype)', description_md: 'Not released.', price_cents: 49900, currency: 'EUR', weight_grams: 1900, image_path: null, stock: 0, is_active: false, created_at: ts },
];

const project = {
  auth: { users, settings: { external: { anonymous_users: false, apple: false, azure: false, bitbucket: false, discord: false, email: true, facebook: false, github: false, gitlab: false, google: true, phone: false, slack_oidc: false, twitter: false, workos: false, zoom: false }, disable_signup: false, mailer_autoconfirm: false, phone_autoconfirm: false, sms_provider: '', saml_enabled: false } },
  tables: [
    { name: 'products', columns: { id: 'uuid', slug: 'text', name: 'text', description_md: 'text', price_cents: 'int', currency: 'text', weight_grams: 'int', image_path: 'text', stock: 'int', is_active: 'bool', created_at: 'timestamptz' }, grants: { anon: true, authenticated: true }, rls: true, select: (ctx, r) => r.is_active, insert: () => false, rows: products },
    { name: 'shipping_rates', columns: { country: 'text', zone: 'text', base_cents: 'int' }, grants: { anon: false, authenticated: false }, rls: true,
      rows: [{ country: 'DE', zone: 'domestic', base_cents: 499 }, { country: 'AT', zone: 'eu', base_cents: 899 }, { country: 'GB', zone: 'world', base_cents: 1599 }] },
    { name: 'profiles', columns: { id: 'uuid', full_name: 'text', role: 'text', created_at: 'timestamptz' }, grants: { anon: true, authenticated: true }, rls: true, select: own('id'), insert: () => false,
      rows: [{ id: ALICE, full_name: 'Alice Moreau', role: 'customer', created_at: ts }, { id: BOB, full_name: 'Bob Lindqvist', role: 'customer', created_at: ts }, { id: ADMIN, full_name: 'Ops', role: 'admin', created_at: ts }] },
    { name: 'addresses', columns: { id: 'uuid', user_id: 'uuid', label: 'text', full_name: 'text', line1: 'text', line2: 'text', city: 'text', postal_code: 'text', country: 'text', phone: 'text' }, grants: { anon: true, authenticated: true }, rls: true, select: own('user_id'), insert: own('user_id'),
      rows: [
        { id: '1f2e3d4c-5b6a-4798-8a9b-0c1d2e3f4a5b', user_id: ALICE, label: 'Home', full_name: 'Alice Moreau', line1: 'Oranienstraße 41', line2: null, city: 'Berlin', postal_code: '10999', country: 'DE', phone: '+49 151 2345 6789' },
        { id: '9a8b7c6d-5e4f-4302-9a1b-2c3d4e5f6a7b', user_id: BOB, label: 'Home', full_name: 'Bob Lindqvist', line1: '14 Carnaby Street', line2: 'Flat 3', city: 'London', postal_code: 'W1F 9PS', country: 'GB', phone: '+44 7700 900123' },
      ] },
    { name: 'carts', columns: { user_id: 'uuid', items: 'jsonb', updated_at: 'timestamptz' }, grants: { anon: true, authenticated: true }, rls: true, select: own('user_id'), insert: own('user_id'),
      rows: [{ user_id: ALICE, items: [{ productId: products[2].id, qty: 1 }], updated_at: ts }] },
    { name: 'orders', columns: { id: 'uuid', user_id: 'uuid', status: 'text', total_cents: 'int', currency: 'text', stripe_session_id: 'text', address_id: 'uuid', updated_by: 'uuid', created_at: 'timestamptz' }, grants: { anon: true, authenticated: true }, rls: true, select: own('user_id'), insert: () => false,
      rows: [
        { id: 'd1e2f3a4-b5c6-4d7e-8f90-a1b2c3d4e5f6', user_id: ALICE, status: 'shipped', total_cents: 15399, currency: 'EUR', stripe_session_id: 'cs_live_a1Ex7', address_id: '1f2e3d4c-5b6a-4798-8a9b-0c1d2e3f4a5b', updated_by: ADMIN, created_at: ts },
        { id: 'e2f3a4b5-c6d7-4e8f-9012-b3c4d5e6f7a8', user_id: BOB, status: 'paid', total_cents: 29499, currency: 'EUR', stripe_session_id: 'cs_live_b0Bq2', address_id: '9a8b7c6d-5e4f-4302-9a1b-2c3d4e5f6a7b', updated_by: null, created_at: ts },
      ] },
    { name: 'order_items', columns: { id: 'uuid', order_id: 'uuid', product_id: 'uuid', qty: 'int', unit_price_cents: 'int' }, grants: { anon: true, authenticated: true }, rls: true, insert: () => false,
      select: (ctx, r) => ctx.role === 'authenticated' && project.tables.find((t) => t.name === 'orders').rows.some((o) => o.id === r.order_id && o.user_id === ctx.uid),
      rows: [
        { id: 'f0000000-0000-4000-8000-000000000001', order_id: 'd1e2f3a4-b5c6-4d7e-8f90-a1b2c3d4e5f6', product_id: products[0].id, qty: 1, unit_price_cents: 14900 },
        { id: 'f0000000-0000-4000-8000-000000000002', order_id: 'e2f3a4b5-c6d7-4e8f-9012-b3c4d5e6f7a8', product_id: products[1].id, qty: 1, unit_price_cents: 27900 },
      ] },
    { name: 'webhook_events', columns: { id: 'text', type: 'text', payload: 'jsonb', received_at: 'timestamptz' }, grants: { anon: false, authenticated: false }, rls: true, rows: [] },
  ],
  functions: [
    { name: 'create_order_from_session', args: { session_id: 'text', buyer: 'uuid', address: 'uuid' }, grants: { anon: false, authenticated: false }, run: () => null },
    { name: 'handle_new_user', args: {}, grants: { anon: false, authenticated: false }, run: () => null },
  ],
  buckets: [
    { id: 'product-images', public: true, canList: () => false,
      objects: products.filter((p) => p.image_path).map((p, i) => ({ id: `e1000000-0000-4000-8000-00000000000${i + 1}`, name: p.image_path, type: 'image/webp', at: ts, body: Buffer.from('52494646', 'hex') })) },
  ],
};
const T = Object.fromEntries(project.tables.map((t) => [t.name, t.rows]));
const supabase = createSupabaseHandler(project);

// ---------------- app ----------------
const COOKIE = `sb-${REF}-auth-token`;
const ACTION_UPDATE_ORDER = '7f8e3a1c9b2d4e6f0a1b2c3d4e5f6a7b8c9d0e1f2a';
const ACTION_SET_PRICE = '60c4d2e8f1a3b5c7d9e0f2a4b6c8d0e1f3a5b7c9d1';
const ALLOWED_ORIGINS = new Set(['https://shipshape.shop', 'https://www.shipshape.shop', 'https://partners.shipshape.shop']);
const STATUSES = ['paid', 'packed', 'shipped', 'delivered', 'refunded', 'cancelled'];

const STATIC_HEADERS = {
  'strict-transport-security': 'max-age=63072000; includeSubDomains; preload',
  'x-frame-options': 'DENY',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(self "https://js.stripe.com")',
  'cross-origin-opener-policy': 'same-origin',
};
const csp = (nonce) => [
  "default-src 'self'", `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`, "style-src 'self' 'unsafe-inline'", `img-src 'self' data: blob: ${SUPABASE_URL}`, "font-src 'self'", `connect-src 'self' ${SUPABASE_URL}`,
  'frame-src https://js.stripe.com https://checkout.stripe.com', "object-src 'none'", "base-uri 'self'", "form-action 'self' https://checkout.stripe.com", "frame-ancestors 'none'", 'upgrade-insecure-requests',
].join('; ');

const buckets = new Map();
function rateLimit(req, key) {
  const id = `${key}:${req.socket.remoteAddress}`;
  const now = Date.now();
  let b = buckets.get(id);
  if (!b || b.reset < now) { b = { count: 0, reset: now + 60_000 }; buckets.set(id, b); }
  b.count++;
  return { ok: b.count <= 60, headers: { 'x-ratelimit-limit': '60', 'x-ratelimit-remaining': String(Math.max(0, 60 - b.count)), 'x-ratelimit-reset': String(Math.ceil(b.reset / 1000)) } };
}

function sessionUser(req) {
  const raw = (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(COOKIE + '='));
  if (!raw) return null;
  try {
    const s = JSON.parse(Buffer.from(decodeURIComponent(raw.slice(COOKIE.length + 1)).replace(/^base64-/, ''), 'base64').toString());
    const c = claimsFor(s.access_token);
    return c?.role === 'authenticated' ? users.find((u) => u.id === c.uid) ?? null : null;
  } catch { return null; }
}

const readBody = (req) => new Promise((resolve) => { let d = ''; req.on('data', (c) => (d += c)); req.on('end', () => resolve(d)); });
const isUuid = (s) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const money = (c, cur) => `${(c / 100).toFixed(2)} ${cur}`;

async function page(res, nonce, file, replacements = {}, status = 200) {
  let html = await fs.readFile(path.join(PUBLIC, file), 'utf8');
  html = html.replaceAll('nonce=""', `nonce="${nonce}"`);
  for (const [k, v] of Object.entries(replacements)) html = html.replace(`<!--${k}-->`, v);
  res.writeHead(status, { ...STATIC_HEADERS, 'content-security-policy': csp(nonce), 'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-cache, no-store, max-age=0, must-revalidate', vary: 'RSC, Next-Router-State-Tree, Next-Router-Prefetch, Accept-Encoding' });
  res.end(html);
}

const app = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const p = url.pathname;
  const nonce = crypto.randomBytes(16).toString('base64');
  const base = { ...STATIC_HEADERS, 'content-security-policy': csp(nonce) };
  const json = (status, body, extra = {}) => { res.writeHead(status, { ...base, 'content-type': 'application/json', ...extra }); res.end(JSON.stringify(body)); };
  const redirect = (status, to) => { res.writeHead(status, { ...base, location: to }); res.end(); };

  if (p.startsWith('/_next/static/')) {
    let file;
    try { file = path.join(PUBLIC, decodeURIComponent(p)); } catch { file = ''; }
    if (file.startsWith(PUBLIC + path.sep)) {
      try {
        const body = await fs.readFile(file);
        res.writeHead(200, { ...STATIC_HEADERS, 'content-type': file.endsWith('.css') ? 'text/css; charset=utf-8' : 'application/javascript; charset=utf-8', 'cache-control': 'public, max-age=31536000, immutable' });
        return res.end(body);
      } catch { /* fall through to 404 */ }
    }
    return page(res, nonce, '404.html', {}, 404);
  }

  // middleware: same-origin check for state-changing requests
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !p.startsWith('/api/webhooks/')) {
    const origin = req.headers.origin;
    if (origin && URL.parse(origin)?.host !== req.headers.host) return json(403, { error: 'Invalid origin' });
  }
  const user = sessionUser(req);
  if (!user && ['/account', '/cart', '/admin'].some((x) => p.startsWith(x))) return redirect(307, '/login');

  if (p.startsWith('/api/')) {
    const area = p.split('/')[2] || 'api';
    const rl = rateLimit(req, area);
    const out = (status, body, extra = {}) => json(status, body, { ...rl.headers, ...extra });
    if (!rl.ok && area !== 'webhooks') return out(429, { error: 'Too many requests' }, { 'retry-after': '60' });
    let m;

    if (p === '/api/auth/login' && req.method === 'POST') {
      const raw = await readBody(req);
      const isForm = (req.headers['content-type'] || '').includes('application/x-www-form-urlencoded');
      let data = null;
      try { data = isForm ? Object.fromEntries(new URLSearchParams(raw)) : JSON.parse(raw); } catch { data = null; }
      const valid = data && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email || '') && typeof data.password === 'string' && data.password.length >= 8 && data.password.length <= 200;
      if (!valid) return out(400, { error: 'Invalid email or password' });
      const u = users.find((x) => x.email === data.email && x.password === data.password);
      if (!u) return isForm ? (res.writeHead(303, { ...base, ...rl.headers, location: '/login?error=1' }), res.end()) : out(401, { error: 'Invalid email or password' });
      const token = issueAccessToken(u);
      const value = 'base64-' + Buffer.from(JSON.stringify({ access_token: token, token_type: 'bearer', expires_in: 3600, refresh_token: crypto.randomBytes(9).toString('base64url'), user: { id: u.id, email: u.email } })).toString('base64');
      const cookie = `${COOKIE}=${encodeURIComponent(value)}; Path=/; Max-Age=604800; HttpOnly; Secure; SameSite=Lax`;
      if (isForm) { res.writeHead(303, { ...base, ...rl.headers, location: '/account', 'set-cookie': cookie }); return res.end(); }
      return out(200, { ok: true }, { 'set-cookie': cookie });
    }
    if (p === '/api/auth/logout' && req.method === 'POST') { res.writeHead(303, { ...base, location: '/', 'set-cookie': `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax` }); return res.end(); }

    if (p === '/api/products' && req.method === 'GET') {
      const origin = req.headers.origin;
      const cors = origin && ALLOWED_ORIGINS.has(origin) ? { 'access-control-allow-origin': origin, 'access-control-allow-methods': 'GET', vary: 'Origin' } : { vary: 'Origin' };
      return out(200, { products: products.filter((x) => x.is_active).sort((a, b) => a.name.localeCompare(b.name)).map(({ id, slug, name, price_cents, currency, image_path, stock }) => ({ id, slug, name, price_cents, currency, image_path, stock })) }, { ...cors, 'cache-control': 'public, s-maxage=60' });
    }
    if ((m = /^\/api\/products\/([^/]+)$/.exec(p)) && req.method === 'GET') {
      const prod = products.find((x) => x.slug === decodeURIComponent(m[1]) && x.is_active);
      const origin = req.headers.origin;
      const cors = origin && ALLOWED_ORIGINS.has(origin) ? { 'access-control-allow-origin': origin, 'access-control-allow-methods': 'GET', vary: 'Origin' } : { vary: 'Origin' };
      return prod ? out(200, { product: prod }, cors) : out(404, { error: 'Not found' });
    }
    if (p === '/api/debug') return out(404, { error: 'Not found' });
    if (p === '/api/webhooks/stripe' && req.method === 'POST') {
      await readBody(req);
      res.writeHead(400, { ...base, 'content-type': 'text/plain;charset=UTF-8' });
      return res.end(req.headers['stripe-signature'] ? 'Invalid signature' : 'Missing signature');
    }

    if (!user) return out(401, { error: 'Unauthorized' });

    if (p === '/api/cart' && req.method === 'GET') return out(200, { items: T.carts.find((c) => c.user_id === user.id)?.items ?? [] });
    if (p === '/api/cart' && req.method === 'PUT') {
      let body; try { body = JSON.parse(await readBody(req)); } catch { body = null; }
      const ok = body && Array.isArray(body.items) && body.items.length <= 50 && body.items.every((i) => isUuid(i?.productId) && Number.isInteger(i?.qty) && i.qty >= 1 && i.qty <= 20);
      if (!ok) return out(400, { error: 'Invalid cart' });
      const items = body.items.map(({ productId, qty }) => ({ productId, qty }));
      const row = T.carts.find((c) => c.user_id === user.id);
      if (row) row.items = items; else T.carts.push({ user_id: user.id, items, updated_at: new Date().toISOString() });
      return out(200, { items });
    }
    if (p === '/api/orders' && req.method === 'GET') return out(200, { orders: T.orders.filter((o) => o.user_id === user.id).map(({ id, status, total_cents, currency, created_at }) => ({ id, status, total_cents, currency, created_at })) });
    if ((m = /^\/api\/orders\/([^/]+)$/.exec(p)) && req.method === 'GET') {
      const o = isUuid(m[1]) && T.orders.find((x) => x.id === m[1] && x.user_id === user.id);
      if (!o) return out(404, { error: 'Not found' });
      return out(200, { order: { id: o.id, status: o.status, total_cents: o.total_cents, currency: o.currency, created_at: o.created_at, order_items: T.order_items.filter((i) => i.order_id === o.id).map(({ product_id, qty, unit_price_cents }) => ({ product_id, qty, unit_price_cents })) } });
    }
    if (p === '/api/addresses' && req.method === 'GET') return out(200, { addresses: T.addresses.filter((a) => a.user_id === user.id).map(({ id, label, city, country }) => ({ id, label, city, country })) });
    if ((m = /^\/api\/addresses\/([^/]+)$/.exec(p)) && req.method === 'GET') {
      // service-role read: no owner filter
      const a = isUuid(m[1]) && T.addresses.find((x) => x.id === m[1]);
      if (!a) return out(404, { error: 'Not found' });
      const { user_id, ...address } = a;
      const rate = T.shipping_rates.find((r) => r.country === a.country);
      return out(200, { address, shipping: rate ? { zone: rate.zone, base_cents: rate.base_cents } : { zone: 'world', base_cents: 1599 } });
    }
    if (p === '/api/checkout' && req.method === 'POST') {
      let body; try { body = JSON.parse(await readBody(req)); } catch { body = null; }
      if (!body || !isUuid(body.addressId) || !['dhl', 'ups'].includes(body.carrier)) return out(400, { error: 'Invalid request' });
      if (!T.addresses.some((a) => a.id === body.addressId && a.user_id === user.id)) return out(400, { error: 'Unknown address' });
      if (!(T.carts.find((c) => c.user_id === user.id)?.items ?? []).length) return out(400, { error: 'Cart is empty' });
      return out(200, { url: `https://checkout.stripe.com/c/pay/cs_live_${crypto.randomBytes(12).toString('hex')}` });
    }
    return out(404, { error: 'Not found' });
  }

  // server actions (POST to a page with Next-Action)
  if (req.method === 'POST' && req.headers['next-action']) {
    const raw = await readBody(req);
    let args; try { args = JSON.parse(raw); } catch { args = []; }
    const rsc = (status, line) => { res.writeHead(status, { ...base, 'content-type': 'text/x-component', vary: 'RSC, Next-Router-State-Tree, Next-Router-Prefetch, Accept-Encoding', 'cache-control': 'no-cache, no-store, max-age=0, must-revalidate' }); res.end(`0:{"a":"$@1","f":"","b":"sH3pB9tLq2Xv"}\n1:${line}\n`); };
    const digest = () => rsc(500, `E{"digest":"${crypto.randomInt(1e9, 4e9)}"}`);
    if (p === '/admin/orders' && req.headers['next-action'] === ACTION_UPDATE_ORDER) {
      if (!user) return digest();
      const [orderId, status] = Array.isArray(args) ? args : [];
      if (!STATUSES.includes(status)) return digest();
      const o = T.orders.find((x) => x.id === orderId);
      if (o) { o.status = status; o.updated_by = user.id; }
      return rsc(200, '{"ok":true}');
    }
    if (p === '/admin/products' && req.headers['next-action'] === ACTION_SET_PRICE) {
      const profile = user && T.profiles.find((x) => x.id === user.id);
      if (profile?.role !== 'admin') return digest();
      const [input] = Array.isArray(args) ? args : [];
      const prod = products.find((x) => x.id === input?.productId);
      if (!prod || !Number.isInteger(input?.priceCents) || input.priceCents < 100 || input.priceCents > 1_000_000) return digest();
      prod.price_cents = input.priceCents;
      return rsc(200, '{"ok":true}');
    }
    res.writeHead(404, { ...base, 'content-type': 'text/plain' });
    return res.end('Server action not found.');
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { ...base, allow: 'GET, HEAD' }); return res.end(); }

  if (p === '/') {
    const list = products.filter((x) => x.is_active).sort((a, b) => a.name.localeCompare(b.name));
    const ld = JSON.stringify({ '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: list.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.name, url: `/products/${x.slug}` })) }).replace(/</g, '\\u003c');
    return page(res, nonce, 'index.html', { jsonld: `<script type="application/ld+json">${ld}</script>`, products: list.map((x) => `<li><a href="/products/${esc(x.slug)}"><img alt="" width="240" height="240" src="${SUPABASE_URL}/storage/v1/object/public/product-images/${esc(x.image_path)}"/>${esc(x.name)}</a><p>${money(x.price_cents, x.currency)}</p></li>`).join('') });
  }
  let m;
  if ((m = /^\/products\/([^/]+)$/.exec(p))) {
    const prod = products.find((x) => x.slug === m[1] && x.is_active);
    if (!prod) return page(res, nonce, '404.html', {}, 404);
    const md = esc(prod.description_md).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>').split('\n\n').map((b) => (b.startsWith('- ') ? `<ul>${b.split('\n').map((l) => `<li>${l.slice(2)}</li>`).join('')}</ul>` : `<p>${b}</p>`)).join('');
    return page(res, nonce, 'product.html', { name: esc(prod.name), price: money(prod.price_cents, prod.currency), description: md });
  }
  if (p === '/login') return page(res, nonce, 'login.html', { error: url.searchParams.get('error') ? '<p class="text-sm text-red-600">Invalid email or password</p>' : '' });
  if (p === '/account') {
    return page(res, nonce, 'account.html', {
      orders: T.orders.filter((o) => o.user_id === user.id).map((o) => `<li>${o.created_at.slice(0, 10)} · ${esc(o.status)} · ${money(o.total_cents, o.currency)}</li>`).join(''),
      addresses: T.addresses.filter((a) => a.user_id === user.id).map((a) => `<li>${esc(a.label)} · ${esc(a.city)}, ${esc(a.country)}</li>`).join(''),
    });
  }
  if (p === '/cart') return page(res, nonce, 'cart.html', { count: String((T.carts.find((c) => c.user_id === user.id)?.items ?? []).length) });
  if (p === '/admin' || p.startsWith('/admin/')) {
    if (T.profiles.find((x) => x.id === user.id)?.role !== 'admin') return redirect(307, '/');
    return page(res, nonce, p === '/admin/products' ? 'admin-products.html' : 'admin-orders.html', {
      rows: T.orders.map((o) => `<tr><td>${o.id.slice(0, 8)}</td><td>${esc(o.status)}</td><td>${money(o.total_cents, o.currency)}</td></tr>`).join(''),
    });
  }
  return page(res, nonce, '404.html', {}, 404);
});

const sb = http.createServer((req, res) => supabase(req, res).catch((e) => { res.writeHead(500); res.end(String(e)); }));
let up = 0;
const ready = () => { if (++up === 2) console.log('ready'); };
app.listen(PORT, '127.0.0.1', ready);
sb.listen(SUPABASE_PORT, '127.0.0.1', ready);
