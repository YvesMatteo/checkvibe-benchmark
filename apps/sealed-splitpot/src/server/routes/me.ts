import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import { db } from '../db/client';
import { users } from '../db/schema';
import { requireUser, type AuthUser } from '../middleware/auth';

const me = new Hono<{ Variables: { user: AuthUser } }>();
me.use(requireUser);

me.get('/', async (c) => {
  const u = await db.query.users.findFirst({ where: eq(users.id, c.get('user').sub), columns: { passwordHash: false } });
  return c.json({ user: u });
});

// settings page: update name / email
me.patch('/', async (c) => {
  const body = await c.req.json();
  const [u] = await db.update(users).set(body).where(eq(users.id, c.get('user').sub)).returning({ id: users.id, email: users.email, name: users.name, isAdmin: users.isAdmin, plan: users.plan });
  return c.json({ user: u });
});

export default me;
