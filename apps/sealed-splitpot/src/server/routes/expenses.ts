import { Hono } from 'hono';
import { desc, eq, inArray } from 'drizzle-orm';
import { db } from '../db/client';
import { expenses, members } from '../db/schema';
import { requireUser, type AuthUser } from '../middleware/auth';

const expensesRoute = new Hono<{ Variables: { user: AuthUser } }>();
expensesRoute.use(requireUser);

// all expenses from the caller's groups
expensesRoute.get('/', async (c) => {
  const mine = db.select({ id: members.groupId }).from(members).where(eq(members.userId, c.get('user').sub));
  const rows = await db.select().from(expenses).where(inArray(expenses.groupId, mine)).orderBy(desc(expenses.createdAt));
  return c.json({ expenses: rows });
});

expensesRoute.get('/:id', async (c) => {
  const expense = await db.query.expenses.findFirst({
    where: eq(expenses.id, Number(c.req.param('id'))),
    with: { group: true, payer: { columns: { id: true, name: true, email: true } } },
  });
  if (!expense) return c.json({ error: 'Not found' }, 404);
  return c.json({ expense });
});

export default expensesRoute;
