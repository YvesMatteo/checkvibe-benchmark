import { db, schema } from '../../db';

// Protected by server/middleware/admin.ts
export default defineEventHandler(async () => {
  const rows = await db.select({ id: schema.users.id, email: schema.users.email, name: schema.users.name, role: schema.users.role }).from(schema.users);
  return { users: rows };
});
