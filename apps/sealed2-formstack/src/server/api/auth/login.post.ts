import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db, schema } from '../../db';

export default defineEventHandler(async (event) => {
  const body = await readBody<{ email?: string; password?: string }>(event);
  const user = await db.query.users.findFirst({ where: eq(schema.users.email, String(body?.email ?? '').toLowerCase()) });
  if (!user || !(await bcrypt.compare(String(body?.password ?? ''), user.passwordHash))) {
    throw createError({ statusCode: 401, statusMessage: 'Invalid email or password' });
  }
  setTokenCookie(event, signToken(user));
  return { user: { id: user.id, email: user.email, name: user.name, role: user.role } };
});
