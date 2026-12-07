import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db, schema } from '../../db';

const FormPatch = z
  .object({
    title: z.string().min(1).max(200),
    description: z.string().max(5000).nullable(),
    fields: z.array(z.object({ name: z.string(), label: z.string(), type: z.enum(['text', 'email', 'textarea', 'select']), required: z.boolean().optional() })),
    webhookUrl: z.string().url().nullable(),
    redirectUrl: z.string().url().nullable(),
    isPublished: z.boolean(),
  })
  .partial()
  .strict();

export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  const id = getRouterParam(event, 'id')!;
  await assertFormAccess(user.id, id);
  const patch = await readValidatedBody(event, FormPatch.parse);
  const [form] = await db.update(schema.forms).set(patch).where(eq(schema.forms.id, id)).returning();
  return { form };
});
