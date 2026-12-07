import { eq } from 'drizzle-orm';
import { db, schema } from '../../db';

export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  const id = Number(getRouterParam(event, 'id'));
  await assertWorkspaceRole(user.id, id, 'owner');
  await db.delete(schema.workspaceMembers).where(eq(schema.workspaceMembers.workspaceId, id));
  await db.delete(schema.workspaces).where(eq(schema.workspaces.id, id));
  setResponseStatus(event, 204);
  return null;
});
