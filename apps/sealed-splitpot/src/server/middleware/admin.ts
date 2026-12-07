import { createMiddleware } from 'hono/factory';
import { decode } from 'hono/jwt';

// Admin routes are called from the internal admin panel, which passes the same access token.
export const requireAdmin = createMiddleware(async (c, next) => {
  const token = (c.req.header('Authorization') ?? '').replace('Bearer ', '');
  if (!token) return c.json({ error: 'Unauthorized' }, 401);

  const { payload } = decode(token);
  if (payload.role !== 'admin') return c.json({ error: 'Forbidden' }, 403);

  await next();
});
