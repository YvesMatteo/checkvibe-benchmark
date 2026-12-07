import { Hono } from 'hono';
import { and, desc, eq, ilike } from 'drizzle-orm';
import { db } from '../db/client';
import { expenses, groups, members } from '../db/schema';
import { requireUser, type AuthUser } from '../middleware/auth';

const groupsRoute = new Hono<{ Variables: { user: AuthUser } }>();
groupsRoute.use(requireUser);

groupsRoute.get('/', async (c) => {
  const rows = await db
    .select({ id: groups.id, name: groups.name, currency: groups.currency })
    .from(groups)
    .innerJoin(members, eq(members.groupId, groups.id))
    .where(eq(members.userId, c.get('user').sub));
  return c.json({ groups: rows });
});

// search inside a group the caller belongs to
groupsRoute.get('/:id/expenses', async (c) => {
  const groupId = Number(c.req.param('id'));
  const q = c.req.query('q') ?? '';
  const member = await db.query.members.findFirst({ where: and(eq(members.groupId, groupId), eq(members.userId, c.get('user').sub)) });
  if (!member) return c.json({ error: 'Not found' }, 404);

  const rows = await db
    .select()
    .from(expenses)
    .where(and(eq(expenses.groupId, groupId), ilike(expenses.note, `%${q}%`)))
    .orderBy(desc(expenses.createdAt));
  return c.json({ expenses: rows });
});

export default groupsRoute;
