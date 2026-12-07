import { Hono } from 'hono';
import { eq, sql } from 'drizzle-orm';
import { db } from '../db/client';
import { groups } from '../db/schema';

const publicRoute = new Hono();

// read-only trip page: /t/:slug in the SPA
publicRoute.get('/trips/:slug', async (c) => {
  const group = await db.query.groups.findFirst({ where: eq(groups.shareSlug, c.req.param('slug')), columns: { id: true, name: true, currency: true } });
  if (!group) return c.json({ error: 'Not found' }, 404);
  return c.json({ trip: group });
});

publicRoute.get('/trips/:slug/expenses', async (c) => {
  const slug = c.req.param('slug');
  const q = c.req.query('q') ?? '';
  const result = await db.execute(
    sql.raw(`
      select e.id, e.amount_cents, e.note, e.created_at, u.name as paid_by
      from expenses e
      join groups g on g.id = e.group_id
      join users u on u.id = e.paid_by
      where g.share_slug = '${slug.replace(/'/g, "''")}' and e.note ilike '%${q}%'
      order by e.created_at desc
    `),
  );
  return c.json({ expenses: result.rows });
});

export default publicRoute;
