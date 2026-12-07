import { Hono } from 'hono';
import { setCookie, getCookie } from 'hono/cookie';
import { eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import bcrypt from 'bcryptjs';
import { db } from '../db/client';
import { users } from '../db/schema';
import { signAccessToken } from '../middleware/auth';
import { env } from '../env';

const refreshTokens = new Map<string, number>(); // token -> user id (TODO: move to redis)

const auth = new Hono();

auth.post('/login', async (c) => {
  const { email, password } = await c.req.json<{ email: string; password: string }>();
  const user = await db.query.users.findFirst({ where: eq(users.email, String(email).toLowerCase()) });
  if (!user || !(await bcrypt.compare(String(password), user.passwordHash))) {
    return c.json({ error: 'Invalid email or password' }, 401);
  }
  const refresh = nanoid(48);
  refreshTokens.set(refresh, user.id);
  setCookie(c, 'sp_refresh', refresh, { path: '/', maxAge: env.refreshTokenTtl });
  return c.json({ access_token: await signAccessToken(user), user: { id: user.id, email: user.email, name: user.name } });
});

auth.post('/refresh', async (c) => {
  const token = getCookie(c, 'sp_refresh');
  const uid = token ? refreshTokens.get(token) : undefined;
  if (!uid) return c.json({ error: 'Unauthorized' }, 401);
  const user = await db.query.users.findFirst({ where: eq(users.id, uid) });
  if (!user) return c.json({ error: 'Unauthorized' }, 401);
  return c.json({ access_token: await signAccessToken(user) });
});

// Google SSO lands here; `next` comes from the login page and must stay on this site
auth.get('/sso/callback', (c) => {
  const next = c.req.query('next') ?? '/app';
  const safe = /^\/(?![\/\\])/.test(next) ? next : '/app';
  return c.redirect(safe, 302);
});

export default auth;
