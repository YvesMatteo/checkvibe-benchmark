import { Hono } from 'hono';
import { and, eq } from 'drizzle-orm';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { db } from '../db/client';
import { expenses, members } from '../db/schema';
import { requireUser, type AuthUser } from '../middleware/auth';

const UPLOAD_DIR = path.resolve('uploads/receipts');
const receipts = new Hono<{ Variables: { user: AuthUser } }>();
receipts.use(requireUser);

receipts.get('/:file', async (c) => {
  const file = path.basename(c.req.param('file'));
  const expense = await db.query.expenses.findFirst({ where: eq(expenses.receiptFile, file) });
  if (!expense) return c.json({ error: 'Not found' }, 404);
  const member = await db.query.members.findFirst({ where: and(eq(members.groupId, expense.groupId), eq(members.userId, c.get('user').sub)) });
  if (!member) return c.json({ error: 'Not found' }, 404);

  const body = await readFile(path.join(UPLOAD_DIR, file));
  return c.body(body, 200, { 'Content-Type': file.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg' });
});

export default receipts;
