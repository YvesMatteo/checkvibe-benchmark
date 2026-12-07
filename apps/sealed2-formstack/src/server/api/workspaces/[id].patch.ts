import { eq } from 'drizzle-orm';
import { db, schema } from '../../db';

// Workspace settings: name and slug.
export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  const id = Number(getRouterParam(event, 'id'));
  await assertWorkspaceRole(user.id, id, 'owner');
  const body = await readBody(event);
  const [workspace] = await db.update(schema.workspaces).set({ ...body }).where(eq(schema.workspaces.id, id)).returning();
  return { workspace };
});
