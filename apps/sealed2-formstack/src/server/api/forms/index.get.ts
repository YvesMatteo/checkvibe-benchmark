import { inArray } from 'drizzle-orm';
import { db, schema } from '../../db';

export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  const ids = await myWorkspaceIds(user.id);
  if (!ids.length) return { forms: [] };
  const forms = await db
    .select({ id: schema.forms.id, title: schema.forms.title, workspaceId: schema.forms.workspaceId, isPublished: schema.forms.isPublished })
    .from(schema.forms)
    .where(inArray(schema.forms.workspaceId, ids));
  return { forms };
});
