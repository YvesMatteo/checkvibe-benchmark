import { sql } from 'drizzle-orm';
import { db } from '../../db';

export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  const q = String(getQuery(event).q ?? '');
  const ids = (await myWorkspaceIds(user.id)).join(',') || '0';
  try {
    const rows = db.all(
      sql.raw(`SELECT id, title FROM forms WHERE workspace_id IN (${ids}) AND title LIKE '%${q}%' ORDER BY created_at DESC`),
    );
    return { forms: rows };
  } catch (e) {
    throw createError({ statusCode: 400, statusMessage: (e as Error).message });
  }
});
