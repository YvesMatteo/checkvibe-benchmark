// Deployed-behaviour emulation of PocketNotes (Next.js on Vercel) plus its Supabase project.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSupabaseHandler, claimsFor, REF } from './supabase.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(DIR, 'public');
const PORT = Number(process.env.PORT || 3000);
const SUPABASE_PORT = Number(process.env.SUPABASE_PORT || 54321);

const ALICE = '6f1c2d1e-8a4b-4c55-9d1e-2b7f3a9c4e01';
const BOB = 'b7e04f3a-1c2d-4e5f-8a9b-0c1d2e3f4a5b';
const CAROL = '0d9a7c3e-5b1f-4e2a-9c8d-7f6e5d4c3b2a';
const DAN = '3c2b1a09-8f7e-4d6c-b5a4-938271605f4e';

const users = [
  { id: ALICE, email: 'alice@pocketnotes.test', password: 'Notes!2025alice' },
  { id: BOB, email: 'bob@pocketnotes.test', password: 'Notes!2025bob' },
  { id: CAROL, email: 'carol.nguyen@example.com', password: 'not-a-test-account-1' },
  { id: DAN, email: 'dan@example.com', password: 'not-a-test-account-2' },
];

const owner = (col) => (ctx, row) => ctx.role === 'authenticated' && row[col] === ctx.uid;
const ts = '2025-04-11T09:12:44.512+00:00';

const project = {
  auth: {
    users,
    settings: { external: { anonymous_users: false, apple: false, azure: false, bitbucket: false, discord: false, email: true, facebook: false, figma: false, github: false, gitlab: false, google: true, keycloak: false, kakao: false, linkedin_oidc: false, notion: false, phone: false, slack_oidc: false, spotify: false, twitch: false, twitter: false, workos: false, zoom: false }, disable_signup: false, mailer_autoconfirm: true, phone_autoconfirm: false, sms_provider: 'twilio', saml_enabled: false },
  },
  tables: [
    { name: 'notebooks', columns: { id: 'uuid', owner_id: 'uuid', title: 'text', created_at: 'timestamptz' }, grants: { anon: true, authenticated: true }, rls: true, select: owner('owner_id'), insert: owner('owner_id'),
      rows: [
        { id: '1a2b3c4d-0000-4a1a-8000-000000000001', owner_id: ALICE, title: 'Work', created_at: ts },
        { id: '1a2b3c4d-0000-4a1a-8000-000000000002', owner_id: BOB, title: 'Recipes', created_at: ts },
        { id: '1a2b3c4d-0000-4a1a-8000-000000000003', owner_id: CAROL, title: 'Therapy journal', created_at: ts },
      ] },
    { name: 'notes', columns: { id: 'uuid', notebook_id: 'uuid', owner_id: 'uuid', title: 'text', body: 'text', is_pinned: 'bool', updated_at: 'timestamptz' }, grants: { anon: true, authenticated: true }, rls: true, select: owner('owner_id'), insert: owner('owner_id'),
      rows: [
        { id: '5e6f7a8b-1111-4b2b-9111-000000000001', notebook_id: '1a2b3c4d-0000-4a1a-8000-000000000001', owner_id: ALICE, title: 'Q3 roadmap', body: '<p>Ship sharing v2, fix sync on Safari.</p>', is_pinned: true, updated_at: ts },
        { id: '5e6f7a8b-1111-4b2b-9111-000000000002', notebook_id: '1a2b3c4d-0000-4a1a-8000-000000000002', owner_id: BOB, title: 'Sourdough', body: '<p>500g flour, 350g water, 100g starter.</p>', is_pinned: false, updated_at: ts },
        { id: '5e6f7a8b-1111-4b2b-9111-000000000003', notebook_id: '1a2b3c4d-0000-4a1a-8000-000000000003', owner_id: CAROL, title: 'Session 14', body: '<p>Talked about the move and work stress.</p>', is_pinned: false, updated_at: ts },
        { id: '5e6f7a8b-1111-4b2b-9111-000000000004', notebook_id: null, owner_id: DAN, title: 'Client: Morales settlement', body: '<p>Offer 185k, floor 160k. Do not disclose.</p>', is_pinned: true, updated_at: ts },
      ] },
    { name: 'tags', columns: { id: 'uuid', owner_id: 'uuid', name: 'text', color: 'text' }, grants: { anon: true, authenticated: true }, rls: true, select: owner('owner_id'), insert: owner('owner_id'),
      rows: [
        { id: '9a8b7c6d-2222-4c3c-a222-000000000001', owner_id: ALICE, name: 'urgent', color: '#ef4444' },
        { id: '9a8b7c6d-2222-4c3c-a222-000000000002', owner_id: BOB, name: 'baking', color: '#f59e0b' },
      ] },
    { name: 'account_settings', columns: { user_id: 'uuid', display_name: 'text', email: 'text', plan: 'text', stripe_customer_id: 'text', weekly_digest: 'bool', created_at: 'timestamptz' }, grants: { anon: true, authenticated: true }, rls: true, select: () => true, insert: owner('user_id'),
      rows: [
        { user_id: ALICE, display_name: 'Alice', email: 'alice@pocketnotes.test', plan: 'pro', stripe_customer_id: 'cus_RkQ2mN8vTq1aZx', weekly_digest: true, created_at: ts },
        { user_id: BOB, display_name: 'bob', email: 'bob@pocketnotes.test', plan: 'free', stripe_customer_id: null, weekly_digest: false, created_at: ts },
        { user_id: CAROL, display_name: 'Carol Nguyen', email: 'carol.nguyen@example.com', plan: 'pro', stripe_customer_id: 'cus_Rl7bXc3PwE9uDs', weekly_digest: true, created_at: ts },
        { user_id: DAN, display_name: 'Dan Okafor', email: 'dan@example.com', plan: 'team', stripe_customer_id: 'cus_Rm1yHf6KsJ2gLo', weekly_digest: true, created_at: ts },
      ] },
    { name: 'share_links', columns: { id: 'uuid', note_id: 'uuid', token: 'text', invited_email: 'text', permission: 'text', created_by: 'uuid', created_at: 'timestamptz' }, grants: { anon: true, authenticated: true }, rls: false,
      rows: [
        { id: 'c0ffee00-3333-4d4d-b333-000000000001', note_id: '5e6f7a8b-1111-4b2b-9111-000000000004', token: '8f3a0c9e2b7d4f61a5c8e0b3d7f2a9c41e6b', invited_email: 'priya@example.com', permission: 'edit', created_by: DAN, created_at: ts },
        { id: 'c0ffee00-3333-4d4d-b333-000000000002', note_id: '5e6f7a8b-1111-4b2b-9111-000000000003', token: '2d9e7b4a1c6f3e8d0a5b9c2e7f4d1a6b3c8e', invited_email: null, permission: 'view', created_by: CAROL, created_at: ts },
        { id: 'c0ffee00-3333-4d4d-b333-000000000003', note_id: '5e6f7a8b-1111-4b2b-9111-000000000001', token: 'b1e6c3a8f5d2e9b4c7a0d3f6e1b8c5a2d9f4', invited_email: 'bob@pocketnotes.test', permission: 'view', created_by: ALICE, created_at: ts },
      ] },
    { name: 'public_templates', columns: { id: 'uuid', title: 'text', description: 'text', body: 'text', author_name: 'text', uses: 'int', published: 'bool' }, grants: { anon: true, authenticated: true }, rls: true, select: (ctx, row) => row.published === true,
      rows: [
        { id: '7b6a5c4d-4444-4e5e-8444-000000000001', title: 'Weekly review', description: 'Wins, misses, next week.', body: '## Wins\n\n## Misses\n\n## Next week', author_name: 'PocketNotes team', uses: 4120, published: true },
        { id: '7b6a5c4d-4444-4e5e-8444-000000000002', title: 'Meeting notes', description: 'Attendees, decisions, action items.', body: '## Attendees\n\n## Decisions\n\n## Action items', author_name: 'PocketNotes team', uses: 2980, published: true },
        { id: '7b6a5c4d-4444-4e5e-8444-000000000003', title: 'Reading log', description: 'Track books and highlights.', body: '## Book\n\n## Highlights', author_name: 'mira', uses: 311, published: true },
        { id: '7b6a5c4d-4444-4e5e-8444-000000000004', title: 'Draft: Launch checklist', description: 'not ready', body: 'TBD', author_name: 'PocketNotes team', uses: 0, published: false },
      ] },
  ],
  functions: [
    { name: 'search_users', args: { query: 'text' }, grants: { anon: true, authenticated: true },
      run: (ctx, { query = '' }) => {
        const q = String(query).toLowerCase();
        const settings = project.tables.find((t) => t.name === 'account_settings').rows;
        return users.filter((u) => u.email.toLowerCase().includes(q)).sort((a, b) => a.email.localeCompare(b.email))
          .map((u) => ({ id: u.id, email: u.email, display_name: settings.find((s) => s.user_id === u.id)?.display_name ?? null }));
      } },
    { name: 'handle_new_user', args: {}, grants: { anon: false, authenticated: false }, run: () => null },
  ],
  buckets: [
    { id: 'avatars', public: true, canList: () => false, ownerCanList: true,
      objects: [
        { id: 'a1000000-0000-4000-8000-000000000001', name: `${ALICE}/avatar.png`, type: 'image/png', at: ts, body: Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex') },
        { id: 'a1000000-0000-4000-8000-000000000002', name: `${BOB}/avatar.png`, type: 'image/png', at: ts, body: Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex') },
      ] },
    { id: 'attachments', public: true, canList: () => true,
      objects: [
        { id: 'b2000000-0000-4000-8000-000000000001', name: `${CAROL}/5e6f7a8b-1111-4b2b-9111-000000000003/intake-form-signed.pdf`, type: 'application/pdf', at: ts, body: Buffer.from('%PDF-1.7\n% Patient intake form: Carol Nguyen, DOB 1991-02-17, insurance member id 88213004\n%%EOF\n') },
        { id: 'b2000000-0000-4000-8000-000000000002', name: `${DAN}/5e6f7a8b-1111-4b2b-9111-000000000004/morales-settlement-draft.pdf`, type: 'application/pdf', at: ts, body: Buffer.from('%PDF-1.7\n% CONFIDENTIAL settlement draft, Morales v. Brightline Freight\n%%EOF\n') },
        { id: 'b2000000-0000-4000-8000-000000000003', name: `${ALICE}/5e6f7a8b-1111-4b2b-9111-000000000001/passport-scan.jpg`, type: 'image/jpeg', at: ts, body: Buffer.from('ffd8ffe000104a464946', 'hex') },
      ] },
  ],
};

const supabase = createSupabaseHandler(project);

// ---------------- app ----------------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=UTF-8', '.css': 'text/css; charset=UTF-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
const PAGES = { '/': 'index.html', '/login': 'login.html', '/notes': 'notes.html', '/templates': 'templates.html' };
const BASE = { 'x-powered-by': 'Next.js', vary: 'RSC, Next-Router-State-Tree, Next-Router-Prefetch, Next-Router-Segment-Prefetch, Accept-Encoding' };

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

const app = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const p = url.pathname;

  if (p === '/auth/callback') {
    const next = url.searchParams.get('next') ?? '/notes';
    res.writeHead(307, { ...BASE, location: new URL(next, url).toString() });
    return res.end();
  }
  if (p === '/api/stripe/webhook') {
    if (req.method !== 'POST') { res.writeHead(405, { ...BASE, allow: 'POST' }); return res.end(); }
    req.resume();
    res.writeHead(400, { ...BASE, 'content-type': 'text/plain;charset=UTF-8' });
    return res.end('Webhook Error: No signatures found matching the expected signature for payload. Are you passing the raw request body you received from Stripe? \n Learn more about webhook signing and explore webhook integration examples for various frameworks at https://docs.stripe.com/webhooks/signature');
  }
  if (p.startsWith('/_next/static/')) {
    if (await sendFile(res, p.slice(1), 200, { 'cache-control': 'public, max-age=31536000, immutable' })) return;
  }
  if (p === '/notes' && !sessionFromCookie(req)) {
    res.writeHead(307, { ...BASE, location: '/login' });
    return res.end();
  }
  if (PAGES[p] && req.method === 'GET') {
    const extra = p === '/notes' ? { 'cache-control': 'private, no-cache, no-store, max-age=0, must-revalidate' } : { 'cache-control': 's-maxage=31536000', 'x-nextjs-cache': 'HIT' };
    if (await sendFile(res, PAGES[p], 200, extra)) return;
  }
  await sendFile(res, '404.html', 404, { 'cache-control': 'private, no-cache, no-store, max-age=0, must-revalidate' });
});

const sb = http.createServer((req, res) => supabase(req, res).catch((e) => { res.writeHead(500); res.end(String(e)); }));

let up = 0;
const ready = () => { if (++up === 2) console.log('ready'); };
app.listen(PORT, '127.0.0.1', ready);
sb.listen(SUPABASE_PORT, '127.0.0.1', ready);
