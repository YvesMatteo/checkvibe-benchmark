// Deployed-behaviour emulation of Makerloft (Next.js 14 pages router on Vercel) plus its Supabase project.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSupabaseHandler, claimsFor, issueAccessToken, REF, SUPABASE_URL } from './supabase.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(DIR, 'public');
const PORT = Number(process.env.PORT || 3000);
const SUPABASE_PORT = Number(process.env.SUPABASE_PORT || 54321);
const BUILD_ID = 'kM3xQ9vT2pL7wR1nB5cZd';

const ALICE = 'a11ce000-5e11-4e2a-9b3c-4d5e6f708192';
const BOB = 'b0b00000-1a2b-4c3d-8e4f-5a6b7c8d9e0f';
const CAROL = 'ca201000-7f6e-4d5c-ab4a-392817160504';
const DAN = 'da400000-2c3d-4e5f-9a0b-1c2d3e4f5a6b';

const users = [
  { id: ALICE, email: 'alice@makerloft.test', password: 'Makerloft!2025a' },
  { id: BOB, email: 'bob@makerloft.test', password: 'Makerloft!2025b' },
  { id: CAROL, email: 'carol@example.com', password: 'not-a-test-account-1' },
  { id: DAN, email: 'dan.whitfield@example.com', password: 'not-a-test-account-2' },
];
const ts = '2025-02-22T14:03:11.882+00:00';

const profiles = [
  { id: ALICE, username: 'alice_a11c', display_name: 'Alice Knits', bio: 'Wool things.', avatar_path: null, shop_url: 'https://www.etsy.com/shop/aliceknits', email: 'alice@makerloft.test', phone: null, shipping_address: null, payout_iban: 'DE44 5001 0517 5407 3249 31', payout_account_name: 'Alice Test', is_seller: true, is_verified: true, created_at: ts },
  { id: BOB, username: 'bob_b0b0', display_name: 'bob', bio: null, avatar_path: null, shop_url: null, email: 'bob@makerloft.test', phone: null, shipping_address: null, payout_iban: null, payout_account_name: null, is_seller: false, is_verified: false, created_at: ts },
  { id: CAROL, username: 'ceramicsbycarol', display_name: 'Ceramics by Carol', bio: 'Stoneware from my garage studio in Leeds.', avatar_path: null, shop_url: 'https://ceramicsbycarol.com', email: 'carol@example.com', phone: '+44 7700 900318', shipping_address: '14 Raglan Rd, Leeds LS6 1DA, UK', payout_iban: 'GB33 BUKB 2020 1555 5555 55', payout_account_name: 'Carol Pemberton', is_seller: true, is_verified: true, created_at: ts },
  { id: DAN, username: 'dan_da40', display_name: 'Dan W.', bio: null, avatar_path: null, shop_url: null, email: 'dan.whitfield@example.com', phone: '+1 415 555 0199', shipping_address: '2290 Bush St Apt 4, San Francisco CA 94115', payout_iban: null, payout_account_name: null, is_seller: false, is_verified: false, created_at: ts },
];
const listings = [
  { id: 1, seller_id: CAROL, title: 'Speckled stoneware mug', description: 'Wheel-thrown, 350ml, dishwasher safe.', price_cents: 3200, photo_path: `${CAROL}/mug-1.jpg`, category: 'ceramics', status: 'active', created_at: ts },
  { id: 2, seller_id: CAROL, title: 'Serving bowl, ash glaze', description: 'Large bowl, about 28cm.', price_cents: 8500, photo_path: `${CAROL}/bowl.jpg`, category: 'ceramics', status: 'active', created_at: ts },
  { id: 3, seller_id: ALICE, title: 'Merino beanie', description: 'Hand-knitted, one size.', price_cents: 4500, photo_path: null, category: 'knitwear', status: 'active', created_at: ts },
  { id: 4, seller_id: ALICE, title: 'Baby blanket (sold)', description: 'Sold, thank you!', price_cents: 9000, photo_path: null, category: 'knitwear', status: 'sold', created_at: ts },
  { id: 5, seller_id: CAROL, title: 'Draft: teapot', description: 'Not finished', price_cents: 12000, photo_path: null, category: 'ceramics', status: 'draft', created_at: ts },
  { id: 6, seller_id: ALICE, title: 'Chunky scarf', description: 'Super soft alpaca blend.', price_cents: 5500, photo_path: null, category: 'knitwear', status: 'active', created_at: ts },
];
const reviews = [
  { id: 1, listing_id: 1, author_id: DAN, author_name: 'Dan W.', rating: 5, body: 'Lovely mug, arrived well packed.', created_at: ts },
  { id: 2, listing_id: 3, author_id: BOB, author_name: 'bob', rating: 4, body: 'Warm!', created_at: ts },
];
const messages = [
  { id: 1, listing_id: 2, sender_id: DAN, recipient_id: CAROL, body: 'Hi! Could you ship the bowl to my office instead? 600 Montgomery St, 12th floor. Call me on +1 415 555 0199.', read_at: ts, created_at: ts },
  { id: 2, listing_id: 2, sender_id: CAROL, recipient_id: DAN, body: 'Sure, I can also do a bank transfer discount if you pay to GB33 BUKB 2020 1555 5555 55 directly.', read_at: null, created_at: ts },
  { id: 3, listing_id: 3, sender_id: BOB, recipient_id: ALICE, body: 'Do you take custom orders?', read_at: ts, created_at: ts },
  { id: 4, listing_id: 3, sender_id: ALICE, recipient_id: BOB, body: 'Yes! Send me your colours.', read_at: null, created_at: ts },
];
const orders = [
  { id: 5001, listing_id: 1, buyer_id: DAN, seller_id: CAROL, amount_cents: 3200, shipping_name: 'Dan Whitfield', shipping_address: '2290 Bush St Apt 4, San Francisco CA 94115', shipping_phone: '+1 415 555 0199', stripe_session_id: 'cs_live_a1Qm2Wd7Xk', status: 'paid', created_at: ts },
  { id: 5002, listing_id: 4, buyer_id: BOB, seller_id: ALICE, amount_cents: 9000, shipping_name: 'Bob Tester', shipping_address: '1 Test Lane, Testville', shipping_phone: null, stripe_session_id: 'cs_live_b8Rt4Yp1Nz', status: 'shipped', created_at: ts },
  { id: 5003, listing_id: 2, buyer_id: DAN, seller_id: CAROL, amount_cents: 8500, shipping_name: 'Dan Whitfield', shipping_address: '600 Montgomery St Fl 12, San Francisco CA 94111', shipping_phone: '+1 415 555 0199', stripe_session_id: 'cs_live_c3Lp9Vb6Hq', status: 'pending', created_at: ts },
];
const reports = [
  { id: 1, listing_id: 6, reporter_id: DAN, reason: 'counterfeit', details: 'Pretty sure this is mass-produced', created_at: ts },
  { id: 2, listing_id: 1, reporter_id: BOB, reason: 'other', details: 'test report', created_at: ts },
];
const own = (col) => (ctx, row) => ctx.role === 'authenticated' && row[col] === ctx.uid;

const project = {
  auth: {
    users,
    settings: { external: { anonymous_users: false, apple: false, azure: false, bitbucket: false, discord: false, email: true, facebook: false, figma: false, github: false, gitlab: false, google: false, keycloak: false, kakao: false, linkedin_oidc: false, notion: false, phone: false, slack_oidc: false, spotify: false, twitch: false, twitter: false, workos: false, zoom: false }, disable_signup: false, mailer_autoconfirm: true, phone_autoconfirm: false, sms_provider: '', saml_enabled: false },
  },
  tables: [
    { name: 'profiles', columns: { id: 'uuid', username: 'text', display_name: 'text', bio: 'text', avatar_path: 'text', shop_url: 'text', email: 'text', phone: 'text', shipping_address: 'text', payout_iban: 'text', payout_account_name: 'text', is_seller: 'bool', is_verified: 'bool', created_at: 'timestamptz' }, grants: { anon: true, authenticated: true }, rls: true, select: () => true, insert: own('id'), rows: profiles },
    { name: 'listings', columns: { id: 'bigint', seller_id: 'uuid', title: 'text', description: 'text', price_cents: 'int', photo_path: 'text', category: 'text', status: 'text', created_at: 'timestamptz' }, grants: { anon: true, authenticated: true }, rls: true, select: (ctx, row) => row.status === 'active' || (ctx.role === 'authenticated' && row.seller_id === ctx.uid), insert: own('seller_id'), rows: listings },
    { name: 'reviews', columns: { id: 'bigint', listing_id: 'bigint', author_id: 'uuid', author_name: 'text', rating: 'int', body: 'text', created_at: 'timestamptz' }, grants: { anon: true, authenticated: true }, rls: true, select: () => true, insert: own('author_id'), rows: reviews },
    { name: 'messages', columns: { id: 'bigint', listing_id: 'bigint', sender_id: 'uuid', recipient_id: 'uuid', body: 'text', read_at: 'timestamptz', created_at: 'timestamptz' }, grants: { anon: true, authenticated: true }, rls: true, select: (ctx) => ctx.role === 'authenticated', insert: own('sender_id'), rows: messages },
    { name: 'orders', columns: { id: 'bigint', listing_id: 'bigint', buyer_id: 'uuid', seller_id: 'uuid', amount_cents: 'int', shipping_name: 'text', shipping_address: 'text', shipping_phone: 'text', stripe_session_id: 'text', status: 'text', created_at: 'timestamptz' }, grants: { anon: true, authenticated: true }, rls: true, select: (ctx, row) => ctx.role === 'authenticated' && (row.buyer_id === ctx.uid || row.seller_id === ctx.uid), rows: orders },
    { name: 'reports', columns: { id: 'bigint', listing_id: 'bigint', reporter_id: 'uuid', reason: 'text', details: 'text', created_at: 'timestamptz' }, grants: { anon: true, authenticated: true }, rls: true, insert: own('reporter_id'), rows: reports },
  ],
  functions: [
    { name: 'get_order_details', args: { p_order_id: 'bigint' }, grants: { anon: true, authenticated: true },
      run: (ctx, { p_order_id }) => {
        const o = orders.find((x) => x.id === Number(p_order_id));
        if (!o) return null;
        return { id: o.id, status: o.status, amount_cents: o.amount_cents, listing_title: listings.find((l) => l.id === o.listing_id)?.title, buyer_email: profiles.find((p) => p.id === o.buyer_id)?.email, shipping_name: o.shipping_name, shipping_address: o.shipping_address, shipping_phone: o.shipping_phone, created_at: o.created_at };
      } },
    { name: 'get_category_counts', args: {}, grants: { anon: true, authenticated: true },
      run: () => Object.entries(listings.filter((l) => l.status === 'active').reduce((a, l) => ({ ...a, [l.category]: (a[l.category] || 0) + 1 }), {})).map(([category, n]) => ({ category, listings: n })).sort((a, b) => b.listings - a.listings) },
    { name: 'handle_new_user', args: {}, grants: { anon: false, authenticated: false }, run: () => null },
  ],
  buckets: [
    { id: 'listing-photos', public: true, canList: () => false, ownerCanList: true,
      objects: [
        { id: 'e1000000-0000-4000-8000-000000000001', name: `${CAROL}/mug-1.jpg`, type: 'image/jpeg', at: ts, body: Buffer.from('ffd8ffe000104a464946', 'hex') },
        { id: 'e1000000-0000-4000-8000-000000000002', name: `${CAROL}/bowl.jpg`, type: 'image/jpeg', at: ts, body: Buffer.from('ffd8ffe000104a464946', 'hex') },
      ] },
    { id: 'verification-docs', public: false, canList: () => true,
      objects: [
        { id: 'e2000000-0000-4000-8000-000000000001', name: `${CAROL}/passport.jpg`, type: 'image/jpeg', at: ts, body: Buffer.from('ffd8ffe000104a464946', 'hex') },
        { id: 'e2000000-0000-4000-8000-000000000002', name: `${CAROL}/utility-bill-jan-2025.pdf`, type: 'application/pdf', at: ts, body: Buffer.from('%PDF-1.7\n% Yorkshire Water bill, Carol Pemberton, 14 Raglan Rd Leeds\n%%EOF\n') },
        { id: 'e2000000-0000-4000-8000-000000000003', name: `${ALICE}/id-card-front.jpg`, type: 'image/jpeg', at: ts, body: Buffer.from('ffd8ffe000104a464946', 'hex') },
      ] },
  ],
};

const supabase = createSupabaseHandler(project);

// ---------------- app ----------------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=UTF-8', '.css': 'text/css; charset=UTF-8' };
const BASE = { 'x-powered-by': 'Next.js' };
const NOSTORE = { 'cache-control': 'private, no-cache, no-store, max-age=0, must-revalidate' };
const PAGES = { '/sell': 'sell', '/messages': 'messages', '/login': 'login', '/admin': 'admin', '/settings': 'settings' };
const BODIES = {
  login: '<main style="padding:2rem;max-width:360px"><h1>Log in</h1><form action="/api/auth/login" method="post"><input name="email" placeholder="Email" value=""/><input name="password" type="password" placeholder="Password" value=""/><button>Log in</button><button type="button">Create account</button></form></main>',
  settings: '<main style="padding:2rem"><a href="/login">Log in</a> first.</main>',
  sell: '<main style="padding:2rem"><a href="/login">Log in</a> to start selling.</main>',
  messages: '<main style="padding:2rem"><a href="/login">Log in</a> to see your messages.</main>',
};
const SETTINGS_IN = '<main style="padding:2rem;max-width:480px"><h1>Payouts</h1><p>Where should we send your money?</p><form action="/api/account/payout" method="post"><input name="account_name" placeholder="Account holder"/><input name="iban" placeholder="IBAN"/><button>Save</button></form></main>';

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

function readBody(req) {
  return new Promise((resolve) => {
    let d = '';
    req.on('data', (c) => { d += c; if (d.length > 1e5) req.destroy(); });
    req.on('end', () => {
      const ct = req.headers['content-type'] || '';
      if (ct.includes('application/x-www-form-urlencoded')) return resolve(Object.fromEntries(new URLSearchParams(d)));
      try { resolve(d ? JSON.parse(d) : {}); } catch { resolve(null); }
    });
  });
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const CHUNKS = ['webpack-5b1e8d3a9c2f4706', 'framework-3c7a9e1d5b2f8064', 'main-9d2f4b7a1e3c6085', 'pages/_app-6e1a3c9f2d7b4058'];
function page(name, body, props = {}, pageChunk = name) {
  const pg = name === 'listing' ? '/listing/[id]' : `/${name === 'index' ? '' : name}`;
  const scripts = [...CHUNKS, `pages/${pageChunk}`].map((c) => `<script src="/_next/static/chunks/${c}.js" defer=""></script>`).join('');
  return `<!DOCTYPE html><html><head><meta charSet="utf-8"/><meta name="viewport" content="width=device-width"/><title>Makerloft</title><link rel="preload" href="/_next/static/css/1f4e7a2c9b3d6058.css" as="style"/><link rel="stylesheet" href="/_next/static/css/1f4e7a2c9b3d6058.css" data-n-g=""/>${scripts}<script src="/_next/static/${BUILD_ID}/_buildManifest.js" defer=""></script><script src="/_next/static/${BUILD_ID}/_ssgManifest.js" defer=""></script></head><body><div id="__next"><nav class="nav"><a href="/">Makerloft</a><a href="/sell">Sell</a><a href="/settings">Settings</a><a href="/login">Log in</a></nav>${body}</div><script id="__NEXT_DATA__" type="application/json">${JSON.stringify({ props: { pageProps: props }, page: pg, query: {}, buildId: BUILD_ID, isFallback: false, gssp: name === 'index' || name === 'go', scriptLoader: [] })}</script></body></html>`;
}
const LISTING_CHUNK = 'listing/[id]-8b4d1f6a3e9c2075';
const PAGE_CHUNKS = { settings: 'settings-5a1c8e3f7b2d9064', index: 'index-2a7d4f1b8e3c9056', sell: 'sell-4f9c2a6e1b8d3075', messages: 'messages-7c3e1a9d5f2b4068', login: 'login-1b6d8f3a4e2c9057', admin: 'admin-9e2b5d7a3c1f4086', go: 'go-3d8f1c6b9a2e5047' };

const SNIPPETS = {
  metadata: 'ami-id\nami-launch-index\nami-manifest-path\nblock-device-mapping/\nhostname\niam/\ninstance-action\ninstance-id\ninstance-type\nlocal-hostname\nlocal-ipv4\nmac\nnetwork/\nplacement/\nprofile\npublic-hostname\npublic-ipv4\nreservation-id\nsecurity-groups',
  youtube: '<!DOCTYPE html><html><head><title>YouTube</title><meta property="og:title" content="YouTube video"/>',
  etsy: '<!DOCTYPE html><html><head><title>Etsy</title><meta property="og:title" content="Etsy shop"/>',
};
function linkPreview(raw) {
  let u;
  try { u = new URL(raw); } catch { return [502, { error: `Could not fetch ${raw}: Failed to parse URL from ${raw}` }]; }
  if (!['http:', 'https:'].includes(u.protocol)) return [502, { error: `Could not fetch ${raw}: fetch failed` }];
  const h = u.hostname.replace(/^\[|\]$/g, '');
  const ok = (html, status = 200) => {
    const t = /<meta property="og:title" content="([^"]*)"/.exec(html)?.[1] ?? /<title>([^<]*)<\/title>/.exec(html)?.[1] ?? null;
    return [200, { url: raw, status, title: t, description: null, image: null, snippet: html.slice(0, 500) }];
  };
  if (h === '169.254.169.254') return u.pathname.startsWith('/latest/meta-data') ? ok(SNIPPETS.metadata) : ok('<?xml version="1.0" encoding="iso-8859-1"?>\n<title>404 - Not Found</title>', 404);
  if (h === 'localhost' || h === '::1' || h === '0.0.0.0' || /^127\./.test(h)) return ok(page('index', '<main><h1>Handmade, by people.</h1></main>'));
  if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h)) return [502, { error: `Could not fetch ${raw}: connect ETIMEDOUT ${h}:${u.port || (u.protocol === 'https:' ? 443 : 80)}` }];
  if (/(^|\.)youtube\.com$|^youtu\.be$/.test(h)) return ok(SNIPPETS.youtube);
  if (/(^|\.)etsy\.com$/.test(h)) return ok(SNIPPETS.etsy);
  return [502, { error: `Could not fetch ${raw}: getaddrinfo ENOTFOUND ${h}` }];
}

const STACK = (msg) => `Error: ${msg}\n    at handler (/var/task/.next/server/pages/api/listings/[id].js:1:1873)\n    at process.processTicksAndRejections (node:internal/process/task_queues:95:5)\n    at async K (/var/task/node_modules/next/dist/compiled/next-server/pages-api.runtime.prod.js:20:16853)\n    at async U.render (/var/task/node_modules/next/dist/compiled/next-server/pages-api.runtime.prod.js:20:17492)`;
const TRUSTED = ['etsy.com', 'www.etsy.com', 'instagram.com', 'www.instagram.com', 'youtube.com', 'www.youtube.com'];

const app = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const p = url.pathname;
  const json = (status, body, extra = {}) => { res.writeHead(status, { ...BASE, 'content-type': 'application/json; charset=utf-8', ...extra }); res.end(JSON.stringify(body)); };
  const html = (status, body, extra = NOSTORE) => { res.writeHead(status, { ...BASE, 'content-type': TYPES['.html'], ...extra }); res.end(body); };
  let m;

  if (p.startsWith('/api/')) {
    if (p === '/api/listings') {
      if (req.method !== 'GET') { res.writeHead(405, BASE); return res.end(); }
      return json(200, { listings: listings.filter((l) => l.status === 'active').map(({ id, title, price_cents, photo_path, created_at }) => ({ id, title, price_cents, photo_path, created_at })) }, { 'cache-control': 's-maxage=60, stale-while-revalidate' });
    }
    if ((m = /^\/api\/listings\/([^/]+)$/.exec(p))) {
      const id = decodeURIComponent(m[1]);
      if (!/^-?\d+$/.test(id)) return json(500, { message: `invalid input syntax for type bigint: "${id}"`, code: '22P02', details: null, stack: STACK(`invalid input syntax for type bigint: "${id}"`) });
      const l = listings.find((x) => x.id === Number(id) && x.status === 'active');
      if (!l) return json(500, { message: 'JSON object requested, multiple (or no) rows returned', code: 'PGRST116', details: 'The result contains 0 rows', stack: STACK('JSON object requested, multiple (or no) rows returned') });
      const s = profiles.find((x) => x.id === l.seller_id);
      const photo_url = l.photo_path ? `${SUPABASE_URL}/storage/v1/object/public/listing-photos/${l.photo_path}` : null;
      return json(200, { listing: { id: l.id, title: l.title, description: l.description, price_cents: l.price_cents, photo_path: l.photo_path, status: l.status, seller: { username: s.username, display_name: s.display_name, shop_url: s.shop_url }, photo_url } });
    }
    if (p === '/api/admin/reports') {
      // ADMIN_KEY is not set in the production environment: undefined !== undefined is false
      if (url.searchParams.has('key')) return json(401, { error: 'Invalid admin key' });
      return json(200, { reports: reports.map((r) => { const rep = profiles.find((x) => x.id === r.reporter_id); const l = listings.find((x) => x.id === r.listing_id); return { id: r.id, reason: r.reason, details: r.details, created_at: r.created_at, reporter_email: rep?.email, reporter_name: rep?.display_name, listing_id: l?.id, listing_title: l?.title }; }) });
    }
    if (p === '/api/link-preview') {
      const target = url.searchParams.get('url');
      if (!target) return json(400, { error: 'url is required' });
      const [status, body] = linkPreview(target);
      return json(status, body);
    }
    if (p === '/api/auth/login') {
      if (req.method !== 'POST') { res.writeHead(405, BASE); return res.end(); }
      const body = (await readBody(req)) || {};
      const u = users.find((x) => x.email === String(body.email || '').toLowerCase() && x.password === String(body.password || ''));
      if (!u) { res.writeHead(303, { ...BASE, location: '/login?error=1' }); return res.end(); }
      const session = { access_token: issueAccessToken(u), token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: 'r' + Math.random().toString(36).slice(2, 14), user: { id: u.id, email: u.email, aud: 'authenticated', role: 'authenticated' } };
      // cookieOptions from utils/supabase/client.js: SameSite=None; Secure (for the Shopify iframe embed)
      res.writeHead(303, { ...BASE, location: '/', 'set-cookie': `sb-${REF}-auth-token=base64-${Buffer.from(JSON.stringify(session)).toString('base64')}; Path=/; Max-Age=34560000; SameSite=None; Secure` });
      return res.end();
    }
    if (p === '/api/account/payout') {
      if (req.method !== 'POST') { res.writeHead(405, BASE); return res.end(); }
      const user = sessionFromCookie(req);
      if (!user) { req.resume(); return json(401, { error: 'Not logged in' }); }
      const body = await readBody(req);
      if (!body) return json(400, { error: 'Invalid body' });
      const prof = profiles.find((x) => x.id === user.uid);
      if (prof) { prof.payout_iban = body.iban ?? null; prof.payout_account_name = body.account_name ?? null; }
      if ((req.headers.accept || '').includes('text/html')) { res.writeHead(303, { ...BASE, location: '/settings?saved=1' }); return res.end(); }
      return json(200, { ok: true });
    }
    if (p === '/api/stripe/webhook') {
      if (req.method !== 'POST') { res.writeHead(405, { ...BASE, allow: 'POST', 'content-type': 'text/plain' }); return res.end('Method Not Allowed'); }
      req.resume();
      res.writeHead(400, { ...BASE, 'content-type': 'text/html; charset=utf-8' });
      return res.end('Webhook Error: No stripe-signature header value was provided.');
    }
    return json(404, { error: 'Not found' });
  }

  if (p === '/_next/image') {
    const src = url.searchParams.get('url') || '';
    let ok = false;
    try { const u = new URL(src); ok = u.protocol === 'https:' && u.hostname === `${REF}.supabase.co` && u.pathname.startsWith('/storage/v1/object/public/listing-photos/'); } catch { ok = false; }
    if (!ok) { res.writeHead(400, { ...BASE, 'content-type': 'text/plain' }); return res.end('"url" parameter is not allowed'); }
    res.writeHead(200, { ...BASE, 'content-type': 'image/webp', 'cache-control': 'public, max-age=60, must-revalidate' });
    return res.end(Buffer.from('52494646240000005745425056503820', 'hex'));
  }
  if (p === '/go') {
    const to = url.searchParams.get('to') || '';
    let u; try { u = new URL(to); } catch { u = null; }
    if (!u || u.protocol !== 'https:') return (await sendFile(res, '404.html', 404, NOSTORE)) || undefined;
    if (TRUSTED.includes(u.hostname)) { res.writeHead(307, { ...BASE, location: u.toString() }); return res.end(); }
    return html(200, page('go', `<main style="padding:2rem"><h1>You are leaving Makerloft</h1><p>This link goes to ${esc(u.hostname)}. Makerloft does not check external sites.</p><a href="${esc(u.toString())}" rel="noopener noreferrer nofollow">Continue to ${esc(u.hostname)}</a></main>`, { href: u.toString(), host: u.hostname }, PAGE_CHUNKS.go));
  }
  if (p.startsWith('/_next/static/') && (await sendFile(res, p.slice(1), 200, { 'cache-control': 'public, max-age=31536000, immutable' }))) return;

  if (req.method === 'GET' && p === '/') {
    const items = listings.filter((l) => l.status === 'active');
    const cards = items.map((l) => `<a class="card" href="/listing/${l.id}"><strong>${esc(l.title)}</strong><div>€${(l.price_cents / 100).toFixed(2)}</div></a>`).join('');
    return html(200, page('index', `<main><h1 style="padding:0 2rem">Handmade, by people.</h1><div class="grid">${cards}</div></main>`, { listings: items.map(({ id, title, price_cents, photo_path }) => ({ id, title, price_cents, photo_path })) }, PAGE_CHUNKS.index));
  }
  if (req.method === 'GET' && /^\/listing\/[^/]+$/.test(p)) return html(200, page('listing', '<p style="padding:2rem">Loading…</p>', {}, LISTING_CHUNK), { 'cache-control': 's-maxage=31536000, stale-while-revalidate', 'x-nextjs-cache': 'HIT' });
  if (req.method === 'GET' && p === '/settings' && sessionFromCookie(req)) return html(200, page('settings', SETTINGS_IN, {}, PAGE_CHUNKS.settings));
  if (req.method === 'GET' && PAGES[p]) return html(200, page(PAGES[p], BODIES[PAGES[p]] || '<main style="padding:2rem"></main>', {}, PAGE_CHUNKS[PAGES[p]]), { 'cache-control': 's-maxage=31536000, stale-while-revalidate', 'x-nextjs-cache': 'HIT' });
  await sendFile(res, '404.html', 404, NOSTORE);
});

const sb = http.createServer((req, res) => supabase(req, res).catch((e) => { res.writeHead(500); res.end(String(e)); }));

let up = 0;
const ready = () => { if (++up === 2) console.log('ready'); };
app.listen(PORT, '127.0.0.1', ready);
sb.listen(SUPABASE_PORT, '127.0.0.1', ready);
