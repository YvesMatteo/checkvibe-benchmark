import { z } from 'zod';
import { and, eq } from 'drizzle-orm';
import { db, schema } from '../../../../db';
import { deliverWebhook } from '../../../../utils/webhooks';

export default defineEventHandler(async (event) => {
  const form = await db.query.forms.findFirst({
    where: and(eq(schema.forms.id, getRouterParam(event, 'id')!), eq(schema.forms.isPublished, true)),
  });
  if (!form) throw createError({ statusCode: 404, statusMessage: 'Not Found' });

  // only the form's own fields are accepted
  const shape = Object.fromEntries(form.fields.map((f) => [f.name, f.required ? z.string().min(1).max(5000) : z.string().max(5000).optional()]));
  const data = await readValidatedBody(event, z.object(shape).strict().parse);

  const [submission] = await db.insert(schema.submissions).values({ formId: form.id, data, createdAt: new Date().toISOString() }).returning({ id: schema.submissions.id });
  if (form.webhookUrl) await deliverWebhook(form.id, form.webhookUrl, { formId: form.id, submissionId: submission.id, data });
  return { ok: true };
});
