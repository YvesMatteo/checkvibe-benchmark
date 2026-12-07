import { createMiddleware } from 'hono/factory';
import { sign, verify } from 'hono/jwt';
import { env } from '../env';

export type AuthUser = { sub: number; email: string; role: 'user' | 'admin' };

export const signAccessToken = (u: { id: number; email: string; isAdmin: boolean }) =>
  sign({ sub: u.id, email: u.email, role: u.isAdmin ? 'admin' : 'user', exp: Math.floor(Date.now() / 1000) + env.accessTokenTtl }, env.jwtSecret, 'HS256');

export const requireUser = createMiddleware<{ Variables: { user: AuthUser } }>(async (c, next) => {
  const header = c.req.header('Authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return c.json({ error: 'Unauthorized' }, 401);
  try {
    const payload = (await verify(token, env.jwtSecret, 'HS256')) as unknown as AuthUser;
    c.set('user', payload);
  } catch {
    return c.json({ error: 'Invalid token' }, 401);
  }
  await next();
});
