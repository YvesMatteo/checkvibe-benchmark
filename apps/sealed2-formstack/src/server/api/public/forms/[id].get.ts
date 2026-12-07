import { and, eq } from 'drizzle-orm';
import { db, schema } from '../../../db';

// Public form schema for /f/<id>: anyone filling the form needs it.
export default defineEventHandler(async (event) => {
  const form = await db.query.forms.findFirst({
    where: and(eq(schema.forms.id, getRouterParam(event, 'id')!), eq(schema.forms.isPublished, true)),
    columns: { id: true, title: true, description: true, fields: true },
  });
  if (!form) throw createError({ statusCode: 404, statusMessage: 'Not Found' });
  return { form };
});
