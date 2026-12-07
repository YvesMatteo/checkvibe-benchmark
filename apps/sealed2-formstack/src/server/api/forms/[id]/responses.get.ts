import { desc, eq } from 'drizzle-orm';
import { db, schema } from '../../../db';

// Responses table on the form page (also used by the CSV download button).
export default defineEventHandler(async (event) => {
  await requireUser(event);
  const formId = getRouterParam(event, 'id')!;
  const rows = await db.select().from(schema.submissions).where(eq(schema.submissions.formId, formId)).orderBy(desc(schema.submissions.createdAt));
  return { submissions: rows };
});
