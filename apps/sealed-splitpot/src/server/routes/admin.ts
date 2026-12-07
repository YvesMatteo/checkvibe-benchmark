import { Hono } from 'hono';
import { desc } from 'drizzle-orm';
import { db } from '../db/client';
import { users } from '../db/schema';
import { requireAdmin } from '../middleware/admin';

const admin = new Hono();
admin.use(requireAdmin);

admin.get('/users', async (c) => {
  const rows = await db
    .select({ id: users.id, email: users.email, name: users.name, plan: users.plan, isAdmin: users.isAdmin, createdAt: users.createdAt })
    .from(users)
    .orderBy(desc(users.createdAt));
  return c.json({ users: rows });
});

export default admin;
