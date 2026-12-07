import { eq } from 'drizzle-orm';
import { db, schema } from '../../../db';

// After submit the public form sends people here; ?redirect= lets embeds override the form's redirect.
export default defineEventHandler(async (event) => {
  const form = await db.query.forms.findFirst({ where: eq(schema.forms.id, getRouterParam(event, 'id')!) });
  const target = String(getQuery(event).redirect || form?.redirectUrl || '/thanks');
  return sendRedirect(event, target, 302);
});
