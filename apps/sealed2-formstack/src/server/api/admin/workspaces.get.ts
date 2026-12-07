import { eq } from 'drizzle-orm';
import { db, schema } from '../../db';

// Protected by server/middleware/admin.ts
export default defineEventHandler(async () => {
  const rows = await db
    .select({ id: schema.workspaces.id, name: schema.workspaces.name, plan: schema.workspaces.plan, seatLimit: schema.workspaces.seatLimit, ownerEmail: schema.users.email })
    .from(schema.workspaces)
    .innerJoin(schema.users, eq(schema.users.id, schema.workspaces.ownerId));
  return { workspaces: rows };
});
