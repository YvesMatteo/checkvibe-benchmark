import { sql } from 'drizzle-orm';
import { db } from '../db';

// Submissions per form since a date; drizzle's sql`` turns ${} into bound parameters.
export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  const since = String(getQuery(event).since ?? '1970-01-01');
  const rows = db.all(sql`
    SELECT f.id, f.title, COUNT(s.id) AS submissions
      FROM forms f
      JOIN workspace_members m ON m.workspace_id = f.workspace_id AND m.user_id = ${user.id}
      LEFT JOIN submissions s ON s.form_id = f.id AND s.created_at >= ${since}
     GROUP BY f.id`);
  return { rows };
});
