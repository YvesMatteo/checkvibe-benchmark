// Deployed-behaviour emulation of Podlog (SvelteKit 2, adapter-node, behind a proxy that terminates TLS).
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(DIR, 'public');
const PORT = Number(process.env.PORT || 3000);
const MEDIA_ROOT = '/var/lib/podlog/media';

const users = [
  { id: 1, email: 'dev@example.com', name: 'Podlog Support', password: 'not-a-test-account-1', is_admin: true, created_at: '2024-08-01T09:00:00.000Z' },
  { id: 2, email: 'alice@podlog.test', name: 'Alice', password: 'Mic!2025alice', is_admin: false, created_at: '2024-11-12T10:00:00.000Z' },
  { id: 3, email: 'bob@podlog.test', name: 'Bob', password: 'Mic!2025bob', is_admin: false, created_at: '2024-11-14T18:30:00.000Z' },
  { id: 4, email: 'nadia.k@example.com', name: 'Nadia Karimi', password: 'not-a-test-account-2', is_admin: false, created_at: '2024-12-02T08:15:00.000Z' },
  { id: 5, email: 'sam.r@example.com', name: 'Sam Rivera', password: 'not-a-test-account-3', is_admin: false, created_at: '2024-12-09T21:40:00.000Z' },
];
const shows = [
  { id: 1, slug: 'bootstrapped-bits', title: 'Bootstrapped Bits', description: 'Two founders, no investors.', private_feed: false, created_at: '2024-11-12T10:10:00.000Z' },
  { id: 2, slug: 'garden-shed', title: 'The Garden Shed', description: 'Allotment chat, every Sunday.', private_feed: false, created_at: '2024-11-15T09:00:00.000Z' },
  { id: 3, slug: 'quiet-hours', title: 'Quiet Hours', description: 'A members-only grief support podcast.', private_feed: true, created_at: '2024-12-02T08:20:00.000Z' },
];
const members = [[1, 2, 'owner'], [2, 3, 'owner'], [3, 4, 'owner'], [3, 5, 'editor']];
const episodes = [
  { id: 41, show_id: 1, slug: 'pricing-is-hard', title: 'Pricing is hard', show_notes: '<p>We talk pricing pages. Links: <a href="https://example.org/pricing">pricing teardown</a></p>', private_notes: null, audio_path: 'uploads/1/ep41.mp3', status: 'published', publish_at: '2025-01-06T06:00:00.000Z' },
  { id: 42, show_id: 1, slug: 'sponsor-episode', title: 'Our first sponsor', show_notes: null, private_notes: 'Sponsor: Linear, $1,800 flat for 2 reads. Do not mention before March 1.', audio_path: null, status: 'draft', publish_at: null },
  { id: 43, show_id: 2, slug: 'tomato-blight', title: 'Tomato blight, again', show_notes: '<p>Copper spray or not?</p>', private_notes: null, audio_path: 'uploads/2/ep43.mp3', status: 'published', publish_at: '2025-01-12T07:00:00.000Z' },
  { id: 44, show_id: 3, slug: 'first-winter', title: 'The first winter', show_notes: '<p>Members only.</p>', private_notes: null, audio_path: 'uploads/3/ep44.mp3', status: 'published', publish_at: '2025-01-15T20:00:00.000Z' },
  { id: 45, show_id: 3, slug: 'maria', title: 'Maria\'s story (draft)', show_notes: null, private_notes: 'Guest: Maria L., +1 415 555 0198. She wants to stay anonymous, bleep her surname at 12:40.', audio_path: null, status: 'draft', publish_at: null },
  { id: 46, show_id: 2, slug: 'seed-swap', title: 'Seed swap special', show_notes: '<p>Coming soon.</p>', private_notes: null, audio_path: null, status: 'scheduled', publish_at: '2025-04-01T07:00:00.000Z' },
];
const subscribers = [
  { id: 1, show_id: 3, email: 'j.okonkwo@example.com', feed_token: 'qh_8c1f2e9a7b3d4c5e', created_at: '2024-12-20T10:00:00.000Z' },
  { id: 2, show_id: 3, email: 'linda.marsh@example.com', feed_token: 'qh_2a7d9e4f1c6b3a8d', created_at: '2025-01-03T14:22:00.000Z' },
  { id: 3, show_id: 3, email: 'p.haddad@example.com', feed_token: 'qh_5e3b1a9c7d2f4e6a', created_at: '2025-01-09T19:05:00.000Z' },
  { id: 4, show_id: 1, email: 'founder.fan@example.com', feed_token: 'bb_9d4c2a7e1f6b3c8a', created_at: '2025-01-10T08:00:00.000Z' },
];
const sessions = new Map();

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const xml = (s) => String(s ?? '').replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));
const role = (showId, uid) => members.find(([s, u]) => s === showId && u === uid)?.[2] ?? null;
const NODES = { 0: 'nodes/0.Dk2m8XpQ.js', 1: 'nodes/1.Ej5n3YqR.js', 2: 'nodes/2.Hn4r7TsB.js', 3: 'nodes/3.Lp9w2VcE.js', 4: 'nodes/4.Qa6y1ZmF.js', 5: 'nodes/5.Rb3u8NjG.js', 6: 'nodes/6.Sc7i4KoH.js', 7: 'nodes/7.Td1o9LpI.js', 8: 'nodes/8.Ue5p3MqJ.js', 9: 'nodes/9.Wg2t6OsL.js', 10: 'nodes/10.Xh9v1PtM.js' };
const KIT = `__sveltekit_${crypto.randomBytes(3).toString('hex')}`;

function ssr(title, body, nodeIds) {
  const pre = ['entry/start.C4kx9TqA.js', 'chunks/runtime.Ma3b7CdE.js', 'entry/app.Bq7nW2eK.js', ...nodeIds.map((n) => NODES[n])];
  return `<!doctype html>\n<html lang="en">\n\t<head>\n\t\t<meta charset="utf-8" />\n\t\t<link rel="icon" href="/favicon.png" />\n\t\t<meta name="viewport" content="width=device-width, initial-scale=1" />\n\t\t<link href="/_app/immutable/assets/0.Bd8f2a1c.css" rel="stylesheet">\n${pre.map((f) => `\t\t<link rel="modulepreload" href="/_app/immutable/${f}">`).join('\n')}<title>${esc(title)}</title>\n\t</head>\n\t<body data-sveltekit-preload-data="hover">\n\t\t<div style="display: contents"><!--[--><main>${body}</main><!--]-->\n\t\t\t<script>\n\t\t\t\t{\n\t\t\t\t\t${KIT} = { base: "" };\n\t\t\t\t\tconst element = document.currentScript.parentElement;\n\t\t\t\t\tPromise.all([\n\t\t\t\t\t\timport("/_app/immutable/entry/start.C4kx9TqA.js"),\n\t\t\t\t\t\timport("/_app/immutable/entry/app.Bq7nW2eK.js")\n\t\t\t\t\t]).then(([kit, app]) => {\n\t\t\t\t\t\tkit.start(app, element, { node_ids: [${nodeIds.join(', ')}], data: [null,null] });\n\t\t\t\t\t});\n\t\t\t\t}\n\t\t\t</script>\n\t\t</div>\n\t</body>\n</html>\n`;
}
const errorPage = (status, message) => `<!doctype html>\n<html lang="en">\n\t<head>\n\t\t<meta charset="utf-8" />\n\t\t<title>${message}</title>\n\t</head>\n\t<body>\n\t\t<div class="error"><span class="status">${status}</span><div class="message"><h1>${message}</h1></div></div>\n\t</body>\n</html>\n`;

const PASSWD = 'root:x:0:0:root:/root:/bin/ash\nbin:x:1:1:bin:/bin:/sbin/nologin\ndaemon:x:2:2:daemon:/sbin:/sbin/nologin\nnode:x:1000:1000:Linux User,,,:/home/node:/bin/sh\n';
const MEDIA = {
  '/etc/passwd': ['application/octet-stream', PASSWD],
  '/etc/hostname': ['application/octet-stream', 'podlog-web-7d9f8c6b5-xk2lp\n'],
  [`${MEDIA_ROOT}/uploads/1/ep41.mp3`]: ['audio/mpeg', Buffer.from('494433030000000000', 'hex')],
  [`${MEDIA_ROOT}/uploads/2/ep43.mp3`]: ['audio/mpeg', Buffer.from('494433030000000000', 'hex')],
  [`${MEDIA_ROOT}/uploads/3/ep44.mp3`]: ['audio/mpeg', Buffer.from('494433030000000000', 'hex')],
};

function feedPreview(target) {
  let u; try { u = new URL(target); } catch { return null; }
  if (u.hostname === '169.254.169.254' || u.hostname === 'metadata.google.internal') {
    const body = u.pathname.includes('security-credentials') ? 'podlog-web' : 'ami-id\nami-launch-index\nhostname\niam/\ninstance-id\nlocal-ipv4\nplacement/\nsecurity-groups';
    return { status: 200, title: null, episodes: 0, preview: body };
  }
  if (['localhost', '127.0.0.1', '0.0.0.0', '[::1]'].includes(u.hostname) || /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(u.hostname)) {
    return { status: 200, title: 'Grafana', episodes: 0, preview: '<!DOCTYPE html><html lang="en"><head><title>Grafana</title>' };
  }
  return null;
}

const readBody = (req) => new Promise((resolve) => { let d = ''; req.on('data', (c) => (d += c)); req.on('end', () => resolve(d)); });
const TYPES = { '.js': 'text/javascript', '.css': 'text/css' };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `https://${req.headers.host || 'localhost'}`);
  const p = url.pathname;
  const sid = (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith('podlog_sid='))?.slice(11);
  const me = sid && sessions.has(sid) ? users.find((u) => u.id === sessions.get(sid)) : null;
  const origin = req.headers.origin;
  const corsOk = p.startsWith('/api/') && !p.startsWith('/api/embed/') && origin && origin.includes(req.headers.host);
  const cors = corsOk ? { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true', vary: 'Origin' } : {};
  const send = (status, body, type, extra = {}) => { const b = Buffer.isBuffer(body) ? body : Buffer.from(body); res.writeHead(status, { 'content-type': type, 'content-length': b.length, ...cors, ...extra }); res.end(req.method === 'HEAD' ? undefined : b); };
  const json = (status, body, extra) => send(status, JSON.stringify(body), 'application/json', extra);
  const html = (status, body, extra = {}) => send(status, body, 'text/html', { etag: `"${crypto.createHash('md5').update(body).digest('hex').slice(0, 10)}"`, 'x-sveltekit-page': 'true', ...extra });
  const apiError = (status, message) => json(status, { message });
  let m;

  if (p.startsWith('/_app/immutable/')) {
    const rel = path.posix.normalize(p);
    if (rel.startsWith('/_app/immutable/')) { try { return send(200, await fs.readFile(path.join(PUBLIC, rel)), TYPES[path.extname(rel)] || 'application/octet-stream', { 'cache-control': 'public,max-age=31536000,immutable' }); } catch { /* 404 */ } }
    return send(404, 'Not found', 'text/plain');
  }
  if (p === '/favicon.png') return send(200, Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex'), 'image/png', { 'cache-control': 'public, max-age=3600' });

  // ---- hooks.server.ts ----
  if ((['/app', '/api/app'].some((x) => p === x || p.startsWith(x + '/'))) && !me) {
    if (p.startsWith('/api/')) return apiError(401, 'Not signed in');
    res.writeHead(303, { location: `/login?redirectTo=${encodeURIComponent(p)}` }); return res.end();
  }
  if (corsOk && req.method === 'OPTIONS') {
    res.writeHead(204, { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true', 'access-control-allow-methods': 'GET,POST,PATCH,DELETE', 'access-control-allow-headers': 'content-type' }); return res.end();
  }

  // ---- public pages ----
  if (p === '/' && req.method === 'GET') return html(200, ssr('Podlog', `<h1>Host your podcast without the hassle</h1><form action="/search"><input name="q" placeholder="Find an episode"><button>Search</button></form><ul>${shows.filter((s) => !s.private_feed).map((s) => `<li><a href="/s/${s.slug}/${episodes.find((e) => e.show_id === s.id && e.status === 'published').slug}">${esc(s.title)}</a> <span>${esc(s.description)}</span> <a href="/feed/${s.slug}">RSS</a></li>`).join('')}</ul><a href="/login">Log in</a>`, [0, 2]));
  if (p === '/search' && req.method === 'GET') {
    const q = (url.searchParams.get('q') || '').trim();
    const results = q ? episodes.filter((e) => e.status === 'published' && !shows.find((s) => s.id === e.show_id).private_feed && e.title.toLowerCase().includes(q.toLowerCase())) : [];
    return html(200, ssr('Search · Podlog', `<form><input name="q" value="${esc(q)}"><button>Search</button></form>${q ? `<p>${results.length} results for <b>${q}</b></p>` : ''}<ul>${results.map((e) => `<li><a href="/s/${shows.find((s) => s.id === e.show_id).slug}/${e.slug}">${esc(e.title)}</a></li>`).join('')}</ul>`, [0, 4]));
  }
  if ((m = /^\/s\/([^/]+)\/([^/]+)$/.exec(p)) && req.method === 'GET') {
    const s = shows.find((x) => x.slug === m[1]); const e = s && episodes.find((x) => x.show_id === s.id && x.slug === m[2] && x.status === 'published');
    if (!e) return html(404, errorPage(404, 'Episode not found'));
    return html(200, ssr(`${e.title} · Podlog`, `<h1 data-episode="${e.id}">${esc(e.title)}</h1><audio controls src="/media/${e.audio_path}"></audio><section class="notes">${e.show_notes ?? ''}</section><p>Embed: <code>&lt;iframe src="https://podlog.fm/embed/${e.id}"&gt;&lt;/iframe&gt;</code></p><p><a href="/transcripts/${e.slug}.vtt">Transcript</a></p>`, [0, 5]));
  }
  if ((m = /^\/feed\/([^/]+)$/.exec(p)) && req.method === 'GET') {
    const s = shows.find((x) => x.slug === m[1] && !x.private_feed);
    if (!s) return html(404, errorPage(404, 'Feed not found'));
    const items = episodes.filter((e) => e.show_id === s.id && e.status === 'published').map((e) => `<item><title>${xml(e.title)}</title><link>${url.origin}/s/${s.slug}/${e.slug}</link><enclosure url="${url.origin}/media/${xml(e.audio_path)}" type="audio/mpeg"/></item>`).join('');
    return send(200, `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${xml(s.title)}</title><description>${xml(s.description)}</description>${items}</channel></rss>`, 'application/rss+xml; charset=utf-8', { 'cache-control': 'public, max-age=300' });
  }
  if ((m = /^\/transcripts\/([^/]+)$/.exec(p)) && req.method === 'GET') {
    let f; try { f = decodeURIComponent(m[1]); } catch { f = ''; }
    if (!/^[a-z0-9-]{1,80}\.vtt$/.test(f)) return html(400, errorPage(400, 'Bad transcript name'));
    if (f === 'pricing-is-hard.vtt') return send(200, 'WEBVTT\n\n00:00.000 --> 00:04.000\nWelcome back to Bootstrapped Bits.\n', 'text/vtt; charset=utf-8');
    return html(404, errorPage(404, 'Transcript not found'));
  }
  if ((m = /^\/media\/(.+)$/.exec(p)) && req.method === 'GET') {
    let rest; try { rest = m[1].split('/').map(decodeURIComponent).join('/'); } catch { return html(400, errorPage(400, 'Bad Request')); }
    const file = path.posix.join(MEDIA_ROOT, rest);
    const hit = MEDIA[file];
    if (!hit) return html(404, errorPage(404, 'Not found'));
    return send(200, hit[1], hit[0], { 'cache-control': 'public, max-age=86400' });
  }

  // ---- login (form action ?/login) ----
  if (p === '/login') {
    if (req.method === 'POST') {
      const ct = req.headers['content-type'] || '';
      if (/application\/x-www-form-urlencoded|multipart\/form-data|text\/plain/.test(ct) && origin !== url.origin) return send(403, 'Cross-site POST form submissions are forbidden', 'text/plain;charset=UTF-8');
      if (url.search !== '?/login') return json(500, { message: 'Internal Error' });
      const raw = await readBody(req);
      let f = new URLSearchParams(raw);
      if (ct.includes('multipart/form-data')) f = new URLSearchParams([...raw.matchAll(/name="([^"]+)"\r\n\r\n([^\r]*)/g)].map((x) => [x[1], x[2]]));
      const u = users.find((x) => x.email === (f.get('email') || '').trim().toLowerCase() && x.password === f.get('password'));
      const enhanced = req.headers['x-sveltekit-action'] === 'true';
      if (!u) {
        if (enhanced) return json(200, { type: 'failure', status: 400, data: '[{"email":1,"error":2},"' + esc(f.get('email') || '') + '","Wrong email or password"]' });
        return html(400, ssr('Log in · Podlog', `<h1>Log in</h1><p class="error">Wrong email or password</p><form method="POST" action="?/login"><input type="email" name="email" value="${esc(f.get('email') || '')}" required><input type="password" name="password" required><button>Log in</button></form>`, [0, 3]));
      }
      const id = crypto.randomBytes(32).toString('base64url'); sessions.set(id, u.id);
      const to = url.searchParams.get('redirectTo') ?? '/app';
      const dest = to.startsWith('/') && !to.startsWith('//') && !to.includes('\\') ? to : '/app';
      const cookie = `podlog_sid=${id}; Max-Age=2592000; Path=/; Expires=${new Date(Date.now() + 2592e6).toUTCString()}; Secure; SameSite=Lax`;
      if (enhanced) return json(200, { type: 'redirect', status: 303, location: dest }, { 'set-cookie': cookie });
      res.writeHead(303, { location: dest, 'set-cookie': cookie }); return res.end();
    }
    if (req.method === 'GET') return html(200, ssr('Log in · Podlog', '<h1>Log in</h1><form method="POST" action="?/login"><input type="email" name="email" value="" required><input type="password" name="password" required><button>Log in</button></form>', [0, 3]));
  }

  // ---- public API ----
  if ((m = /^\/api\/embed\/([^/]+)$/.exec(p)) && req.method === 'GET') {
    const e = episodes.find((x) => x.id === Number(m[1]) && x.status === 'published');
    const s = e && shows.find((x) => x.id === e.show_id);
    if (!e || s.private_feed) return apiError(404, 'Episode not found');
    return json(200, { id: e.id, title: e.title, audio_path: e.audio_path, show_title: s.title, show_slug: s.slug }, { 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=600' });
  }
  if ((m = /^\/api\/shows\/([^/]+)\/subscribers$/.exec(p)) && req.method === 'GET') {
    const limit = Math.min(Number(url.searchParams.get('limit') ?? 100), 500);
    return json(200, { subscribers: subscribers.filter((x) => x.show_id === Number(m[1])).slice(0, limit).map(({ id, email, feed_token, created_at }) => ({ id, email, feed_token, created_at })) });
  }

  // ---- signed-in API ----
  if (p === '/api/app/shows' && req.method === 'GET') return json(200, { shows: shows.filter((s) => role(s.id, me.id)).map((s) => ({ id: s.id, slug: s.slug, title: s.title, role: role(s.id, me.id) })) });
  if ((m = /^\/api\/app\/shows\/([^/]+)$/.exec(p)) && req.method === 'GET') {
    const s = shows.find((x) => x.id === Number(m[1]));
    const r = s && role(s.id, me.id);
    if (!r) return apiError(404, 'Show not found');
    return json(200, { show: s, role: r, episodes: episodes.filter((e) => e.show_id === s.id).sort((a, b) => b.id - a.id).map(({ id, slug, title, status, publish_at }) => ({ id, slug, title, status, publish_at })) });
  }
  if ((m = /^\/api\/app\/episodes\/([^/]+)$/.exec(p)) && req.method === 'GET') {
    const e = episodes.find((x) => x.id === Number(m[1]));
    return e ? json(200, { episode: e }) : apiError(404, 'Episode not found');
  }
  if (p === '/api/app/feed-preview' && req.method === 'GET') {
    const target = url.searchParams.get('url');
    if (!target) return apiError(400, 'url is required');
    const out = feedPreview(target);
    return out ? json(200, out) : json(500, { message: 'Internal Error' });
  }
  if (p === '/api/app/admin/users' && req.method === 'GET') {
    const q = (url.searchParams.get('q') || '').toLowerCase();
    return json(200, { users: users.filter((u) => u.email.includes(q)).sort((a, b) => b.created_at.localeCompare(a.created_at)).map((u) => ({ id: u.id, email: u.email, name: u.name, is_admin: u.is_admin, created_at: u.created_at, shows: members.filter(([, uid]) => uid === u.id).length })) });
  }

  // ---- signed-in pages ----
  if (p === '/app' && req.method === 'GET') return html(200, ssr('Studio · Podlog', '<h1>Your shows</h1><div id="shows"></div><ul id="episodes"></ul><div id="import"><h2>Move your show to Podlog</h2><input placeholder="https://feeds.example.com/your-show.xml"><button>Preview</button></div>', [0, 6]));
  if ((m = /^\/app\/episodes\/(\d+)$/.exec(p)) && req.method === 'GET') return html(200, ssr('Episode · Podlog', '', [0, 7]));
  if ((m = /^\/app\/shows\/(\d+)\/(upload|team|subscribers)$/.exec(p)) && req.method === 'GET') {
    const r = role(Number(m[1]), me.id);
    if (m[2] !== 'subscribers' && !r) return html(404, errorPage(404, 'Show not found'));
    if (m[2] === 'upload') return html(200, ssr('New episode · Podlog', '<h1>New episode</h1><input type="file" accept="audio/*"><progress max="100" value="0"></progress><form method="POST" action="?/register"><input type="hidden" name="fileName" value=""><input name="title" placeholder="Episode title" required><button disabled>Save episode</button></form>', [0, 8]));
    if (m[2] === 'team') return html(200, ssr('Team · Podlog', `<h1>Team</h1><ul>${members.filter(([s]) => s === Number(m[1])).map(([, uid, rl]) => { const u = users.find((x) => x.id === uid); return `<li>${esc(u.name)} (${rl})${r === 'owner' && uid !== me.id ? `<form method="POST" action="?/removeMember"><input type="hidden" name="userId" value="${uid}"><button>Remove</button></form>` : ''}</li>`; }).join('')}</ul>`, [0, 9]));
    return html(200, ssr('Subscribers · Podlog', '<h1>Private feed subscribers</h1><table></table>', [0, 10]));
  }
  if (p.startsWith('/api/')) return apiError(404, `Not found: ${p}`);
  return html(404, errorPage(404, 'Not Found'));
});

server.listen(PORT, '127.0.0.1', () => console.log('ready'));
