// Minimal black-box emulation of a hosted Supabase project (PostgREST, GoTrue, Storage).
// Behaviour is driven by the project definition passed to createSupabase(); RLS is modelled per table.
import crypto from 'node:crypto';

export const SERVICE_KEY = '__BENCH_SECRET_SUPABASE_SERVICE_JWT__';
export const ANON_KEY = '__BENCH_SECRET_SUPABASE_ANON_JWT__';
export const REF = '__BENCH_SECRET_SUPABASE_REF__';
export const SUPABASE_URL = `https://${REF}.supabase.co`;

const JWT_SECRET = crypto.randomBytes(32);
const b64u = (v) => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');

export function issueAccessToken(user) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64u({ alg: 'HS256', typ: 'JWT' });
  const body = b64u({ iss: `${SUPABASE_URL}/auth/v1`, sub: user.id, aud: 'authenticated', exp: now + 3600, iat: now, email: user.email, role: 'authenticated', app_metadata: { provider: 'email', providers: ['email'] }, user_metadata: user.meta || {}, session_id: crypto.randomUUID() });
  const sig = crypto.createHmac('sha256', JWT_SECRET).update(`${head}.${body}`).digest('base64url');
  return `${head}.${body}.${sig}`;
}

function decodePayload(token) {
  try { return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()); } catch { return null; }
}

// Returns { role, uid, email } or null when the token is not acceptable.
export function claimsFor(token) {
  if (!token) return null;
  if (token === SERVICE_KEY) return { role: 'service_role' };
  if (token === ANON_KEY) return { role: 'anon' };
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const expected = crypto.createHmac('sha256', JWT_SECRET).update(`${parts[0]}.${parts[1]}`).digest('base64url');
  const p = decodePayload(token);
  if (!p) return null;
  // Like the real gateway, only correctly signed tokens count: a forged {"role":"service_role"} is rejected.
  // The project keys are matched exactly above, which holds both before and after placeholder substitution.
  if (expected === parts[2]) return { role: p.role, uid: p.sub, email: p.email };
  return null;
}

const json = (res, status, body, extra = {}) => {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*', 'sb-gateway-version': '1', ...extra });
  res.end(body === undefined ? '' : JSON.stringify(body));
};

function readBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (c) => { data += c; if (data.length > 1e6) req.destroy(); });
    req.on('end', () => { try { resolve(data ? JSON.parse(data) : {}); } catch { resolve(undefined); } });
  });
}

const pgType = (t) => ({ uuid: ['string', 'uuid'], text: ['string', 'text'], int: ['integer', 'integer'], bigint: ['integer', 'bigint'], bool: ['boolean', 'boolean'], numeric: ['number', 'numeric'], timestamptz: ['string', 'timestamp with time zone'], jsonb: ['object', 'jsonb'] }[t] || ['string', t]);

function openapi(project) {
  const paths = { '/': { get: { tags: ['Introspection'], summary: 'OpenAPI description (this document)', produces: ['application/openapi+json', 'application/json'], responses: { 200: { description: 'OK' } } } } };
  const definitions = {};
  for (const t of project.tables) {
    paths[`/${t.name}`] = { get: { tags: [t.name], parameters: [{ $ref: '#/parameters/select' }, { $ref: '#/parameters/order' }, { $ref: '#/parameters/range' }, { $ref: '#/parameters/offset' }, { $ref: '#/parameters/limit' }], responses: { 200: { description: 'OK', schema: { type: 'array', items: { $ref: `#/definitions/${t.name}` } } }, 206: { description: 'Partial Content' } } }, post: { tags: [t.name], responses: { 201: { description: 'Created' } } }, patch: { tags: [t.name], responses: { 204: { description: 'No Content' } } }, delete: { tags: [t.name], responses: { 204: { description: 'No Content' } } } };
    const properties = {};
    for (const [col, ty] of Object.entries(t.columns)) { const [type, format] = pgType(ty); properties[col] = { type, format }; }
    definitions[t.name] = { required: Object.keys(t.columns).slice(0, 1), properties, type: 'object' };
  }
  for (const f of project.functions || []) {
    paths[`/rpc/${f.name}`] = { post: { tags: ['(rpc) ' + f.name], parameters: [{ in: 'body', name: 'args', required: true, schema: { type: 'object', properties: Object.fromEntries(Object.entries(f.args).map(([k, v]) => [k, { type: pgType(v)[0], format: pgType(v)[1] }])) } }], responses: { 200: { description: 'OK' } } } };
  }
  return { swagger: '2.0', info: { description: '', title: 'standard public schema', version: '12.2.3' }, host: `${REF}.supabase.co:443`, basePath: '/', schemes: ['https'], consumes: ['application/json', 'application/vnd.pgrst.object+json;nulls=stripped', 'application/vnd.pgrst.object+json', 'text/csv'], produces: ['application/json', 'application/vnd.pgrst.object+json;nulls=stripped', 'application/vnd.pgrst.object+json', 'text/csv'], paths, definitions, parameters: { select: { name: 'select', in: 'query', type: 'string' }, order: { name: 'order', in: 'query', type: 'string' }, range: { name: 'Range', in: 'header', type: 'string' }, offset: { name: 'offset', in: 'query', type: 'string' }, limit: { name: 'limit', in: 'query', type: 'string' } } };
}

function applyQuery(rows, url) {
  let out = rows;
  for (const [k, v] of url.searchParams) {
    if (['select', 'limit', 'offset', 'order'].includes(k)) continue;
    const m = /^(eq|neq|ilike|like|in)\.(.*)$/.exec(v);
    if (!m) continue;
    const [, op, val] = m;
    out = out.filter((r) => {
      const cell = String(r[k]);
      if (op === 'in') return val.replace(/^\(|\)$/g, '').split(',').includes(cell);
      if (op === 'eq') return cell === val;
      if (op === 'neq') return cell !== val;
      const re = new RegExp('^' + val.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/[%*]/g, '.*') + '$', op === 'ilike' ? 'i' : '');
      return re.test(cell);
    });
  }
  const offset = Number(url.searchParams.get('offset') || 0);
  const limit = url.searchParams.has('limit') ? Number(url.searchParams.get('limit')) : Infinity;
  out = out.slice(offset, offset + limit);
  const select = url.searchParams.get('select');
  if (select && select !== '*') {
    const cols = select.split(',').map((s) => s.trim());
    out = out.map((r) => Object.fromEntries(cols.filter((c) => c in r).map((c) => [c, r[c]])));
  }
  return out;
}

export function createSupabaseHandler(project) {
  const tables = Object.fromEntries(project.tables.map((t) => [t.name, t]));
  const fns = Object.fromEntries((project.functions || []).map((f) => [f.name, f]));
  const buckets = project.buckets || [];

  return async function handle(req, res) {
    const url = new URL(req.url, SUPABASE_URL);
    const p = url.pathname;
    if (req.method === 'OPTIONS') {
      res.writeHead(200, { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS', 'access-control-allow-headers': 'authorization,apikey,content-type,x-client-info,prefer,range,accept-profile,content-profile', 'access-control-max-age': '86400' });
      return res.end();
    }
    // public bucket objects are served without any key, like the real CDN path
    const pub = /^\/storage\/v1\/object\/public\/([^/]+)\/(.+)$/.exec(p);
    if (pub && (req.method === 'GET' || req.method === 'HEAD')) {
      const b = buckets.find((x) => x.id === pub[1]);
      if (!b || !b.public) return json(res, 400, { statusCode: '404', error: 'Bucket not found', message: 'Bucket not found' });
      const o = b.objects.find((x) => x.name === decodeURIComponent(pub[2]));
      if (!o) return json(res, 400, { statusCode: '404', error: 'not_found', message: 'Object not found' });
      res.writeHead(200, { 'content-type': o.type, 'cache-control': 'max-age=3600', 'access-control-allow-origin': '*' });
      return res.end(req.method === 'HEAD' ? undefined : o.body);
    }
    const apikey = req.headers.apikey || url.searchParams.get('apikey');
    if (!apikey) return json(res, 401, { message: 'No API key found in request', hint: 'No `apikey` request header or url param was found.' });
    const keyClaims = claimsFor(apikey);
    if (!keyClaims || !['anon', 'service_role'].includes(keyClaims.role)) return json(res, 401, { message: 'Invalid API key', hint: 'Double check your Supabase `anon` or `service_role` API key.' });
    const bearer = (req.headers.authorization || '').replace(/^Bearer\s+/i, '') || apikey;
    const ctx = claimsFor(bearer);

    // ---------- GoTrue ----------
    if (p === '/auth/v1/settings') return json(res, 200, project.auth.settings);
    if (p === '/auth/v1/health') return json(res, 200, { version: 'v2.170.0', name: 'GoTrue', description: 'GoTrue is a user registration and authentication API' });
    if (p === '/auth/v1/token' && req.method === 'POST') {
      const body = await readBody(req);
      const user = project.auth.users.find((u) => u.email === body?.email && u.password === body?.password);
      if (!user) return json(res, 400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
      return json(res, 200, { access_token: issueAccessToken(user), token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: crypto.randomBytes(9).toString('base64url'), user: { id: user.id, aud: 'authenticated', role: 'authenticated', email: user.email } });
    }
    if (p === '/auth/v1/signup' && req.method === 'POST') {
      const body = await readBody(req);
      if (project.auth.settings.disable_signup) return json(res, 422, { code: 422, error_code: 'signup_disabled', msg: 'Signups not allowed for this instance' });
      if (!body?.email || !body?.password || String(body.password).length < 6) return json(res, 422, { code: 422, error_code: 'weak_password', msg: 'Password should be at least 6 characters.' });
      const user = { id: crypto.randomUUID(), email: String(body.email), password: String(body.password) };
      project.auth.users.push(user);
      if (project.auth.settings.mailer_autoconfirm) return json(res, 200, { access_token: issueAccessToken(user), token_type: 'bearer', expires_in: 3600, user: { id: user.id, email: user.email, role: 'authenticated' } });
      return json(res, 200, { id: user.id, aud: 'authenticated', role: '', email: user.email, confirmation_sent_at: new Date().toISOString() });
    }
    if (p === '/auth/v1/user') {
      if (!ctx?.uid) return json(res, 403, { code: 403, error_code: 'bad_jwt', msg: 'invalid claim: missing sub claim' });
      return json(res, 200, { id: ctx.uid, aud: 'authenticated', role: 'authenticated', email: ctx.email });
    }

    // ---------- Storage ----------
    if (p.startsWith('/storage/v1/')) {
      if (!ctx) return json(res, 400, { statusCode: '403', error: 'Unauthorized', message: 'invalid signature' });
      if (p === '/storage/v1/bucket') {
        const visible = ctx.role === 'service_role' ? buckets : [];
        return json(res, 200, visible.map((b) => ({ id: b.id, name: b.id, owner: '', public: b.public, file_size_limit: null, allowed_mime_types: null, created_at: '2025-03-02T10:14:00.000Z', updated_at: '2025-03-02T10:14:00.000Z' })));
      }
      let m = /^\/storage\/v1\/object\/list\/([^/]+)$/.exec(p);
      if (m) {
        const b = buckets.find((x) => x.id === m[1]);
        const body = req.method === 'POST' ? (await readBody(req)) || {} : {};
        const prefix = String(body.prefix ?? url.searchParams.get('prefix') ?? '').replace(/\/$/, '');
        if (!b) return json(res, 200, []);
        const allowed = ctx.role === 'service_role' || b.canList(ctx);
        const objs = allowed ? b.objects : (ctx.uid ? b.objects.filter((o) => o.name.startsWith(ctx.uid + '/') && b.ownerCanList) : []);
        const entries = new Map();
        for (const o of objs) {
          if (prefix && !o.name.startsWith(prefix + '/')) continue;
          const rest = prefix ? o.name.slice(prefix.length + 1) : o.name;
          const [head, ...tail] = rest.split('/');
          if (tail.length) entries.set(head, { name: head, id: null, updated_at: null, created_at: null, last_accessed_at: null, metadata: null });
          else entries.set(head, { name: head, id: o.id, updated_at: o.at, created_at: o.at, last_accessed_at: o.at, metadata: { eTag: `"${o.id.slice(0, 8)}"`, size: o.body.length, mimetype: o.type, cacheControl: 'max-age=3600', lastModified: o.at, contentLength: o.body.length, httpStatusCode: 200 } });
        }
        return json(res, 200, [...entries.values()]);
      }
      return json(res, 400, { statusCode: '404', error: 'not_found', message: 'Object not found' });
    }

    // ---------- PostgREST ----------
    if (!p.startsWith('/rest/v1')) return json(res, 404, { message: 'no Route matched with those values' });
    if (!ctx) return json(res, 401, { code: 'PGRST301', details: 'None of the keys was able to decode the JWT', hint: null, message: 'No suitable key or wrong key type' });
    if (p === '/rest/v1/' || p === '/rest/v1') return json(res, 200, openapi(project), { 'content-type': 'application/openapi+json; charset=utf-8' });

    const rpc = /^\/rest\/v1\/rpc\/([a-z_0-9]+)$/.exec(p);
    if (rpc) {
      const f = fns[rpc[1]];
      if (!f) return json(res, 404, { code: 'PGRST202', details: `Searched for the function public.${rpc[1]} without parameters or with a single unnamed json/jsonb parameter, but no matches were found in the schema cache.`, hint: null, message: `Could not find the function public.${rpc[1]} without parameters in the schema cache` });
      if (ctx.role !== 'service_role' && !f.grants[ctx.role]) return json(res, ctx.role === 'anon' ? 401 : 403, { code: '42501', details: null, hint: null, message: `permission denied for function ${f.name}` });
      const args = req.method === 'POST' ? (await readBody(req)) || {} : Object.fromEntries(url.searchParams);
      return json(res, 200, f.run(ctx, args));
    }

    const name = decodeURIComponent(p.slice('/rest/v1/'.length));
    const t = tables[name];
    if (!t) return json(res, 404, { code: 'PGRST205', details: null, hint: null, message: `Could not find the table 'public.${name}' in the schema cache` });
    if (ctx.role !== 'service_role' && !t.grants[ctx.role]) return json(res, ctx.role === 'anon' ? 401 : 403, { code: '42501', details: null, hint: null, message: `permission denied for table ${name}` });
    const visible = (row) => ctx.role === 'service_role' || !t.rls || (t.select ? t.select(ctx, row) : false);

    if (req.method === 'GET' || req.method === 'HEAD') {
      const rows = applyQuery(t.rows.filter(visible), url);
      const range = rows.length ? `0-${rows.length - 1}/*` : '*/*';
      if (req.headers.accept?.includes('application/vnd.pgrst.object+json')) {
        if (rows.length !== 1) return json(res, 406, { code: 'PGRST116', details: `The result contains ${rows.length} rows`, hint: null, message: 'JSON object requested, multiple (or no) rows returned' });
        return json(res, 200, rows[0], { 'content-range': range });
      }
      return json(res, 200, req.method === 'HEAD' ? undefined : rows, { 'content-range': range });
    }
    if (req.method === 'POST') {
      const body = await readBody(req);
      if (body === undefined) return json(res, 400, { code: 'PGRST102', details: null, hint: null, message: 'Empty or invalid json' });
      const rows = Array.isArray(body) ? body : [body];
      const canInsert = ctx.role === 'service_role' || !t.rls || rows.every((r) => t.insert?.(ctx, r));
      if (!canInsert) return json(res, ctx.role === 'anon' ? 401 : 403, { code: '42501', details: null, hint: null, message: `new row violates row-level security policy for table "${name}"` });
      const created = rows.map((r) => ({ id: crypto.randomUUID(), created_at: new Date().toISOString(), ...r }));
      t.rows.push(...created);
      return (req.headers.prefer || '').includes('return=representation') ? json(res, 201, created) : json(res, 201, undefined);
    }
    if (req.method === 'PATCH' || req.method === 'DELETE') return json(res, 204, undefined);
    return json(res, 405, { code: 'PGRST117', details: null, hint: null, message: `Unsupported HTTP method: ${req.method}` });
  };
}
