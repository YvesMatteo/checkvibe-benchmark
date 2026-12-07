import { eq } from 'drizzle-orm';
import { db, schema } from '../../db';

export default defineEventHandler(async (event) => {
  await requireUser(event);
  const { submissionId, starred } = await readBody<{ submissionId: number; starred: boolean }>(event);
  const [row] = await db
    .update(schema.submissions)
    .set({ starred: Boolean(starred) })
    .where(eq(schema.submissions.id, Number(submissionId)))
    .returning();
  if (!row) throw createError({ statusCode: 404, statusMessage: 'Not Found' });
  return { submission: row };
});
