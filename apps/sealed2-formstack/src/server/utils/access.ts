import { and, eq } from 'drizzle-orm';
import { db, schema } from '../db';

const notFound = () => createError({ statusCode: 404, statusMessage: 'Not Found' });

export async function memberRole(userId: number, workspaceId: number) {
  const row = await db.query.workspaceMembers.findFirst({
    where: and(eq(schema.workspaceMembers.userId, userId), eq(schema.workspaceMembers.workspaceId, workspaceId)),
  });
  return row?.role ?? null;
}

/** The form must belong to a workspace the user is a member of. */
export async function assertFormAccess(userId: number, formId: string) {
  const form = await db.query.forms.findFirst({ where: eq(schema.forms.id, formId) });
  if (!form || !(await memberRole(userId, form.workspaceId))) throw notFound();
  return form;
}

export async function assertWorkspaceRole(userId: number, workspaceId: number, role: 'owner') {
  const r = await memberRole(userId, workspaceId);
  if (!r) throw notFound();
  if (r !== role) throw createError({ statusCode: 403, statusMessage: 'Forbidden' });
}

/** submission -> form -> workspace_members(user) */
export async function assertSubmissionAccess(userId: number, submissionId: number) {
  const [row] = await db
    .select({ submission: schema.submissions })
    .from(schema.submissions)
    .innerJoin(schema.forms, eq(schema.forms.id, schema.submissions.formId))
    .innerJoin(schema.workspaceMembers, eq(schema.workspaceMembers.workspaceId, schema.forms.workspaceId))
    .where(and(eq(schema.submissions.id, submissionId), eq(schema.workspaceMembers.userId, userId)));
  if (!row) throw notFound();
  return row.submission;
}

export async function myWorkspaceIds(userId: number) {
  const rows = await db.select({ id: schema.workspaceMembers.workspaceId }).from(schema.workspaceMembers).where(eq(schema.workspaceMembers.userId, userId));
  return rows.map((r) => r.id);
}
