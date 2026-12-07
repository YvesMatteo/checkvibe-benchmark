import { desc, eq } from 'drizzle-orm';
import { db, schema } from '../../db';

// Delivery log for the "Webhooks" tab (retry button, last status).
export default defineEventHandler(async (event) => {
  const { formId } = getQuery(event);
  return {
    deliveries: await db
      .select()
      .from(schema.webhookDeliveries)
      .where(formId ? eq(schema.webhookDeliveries.formId, String(formId)) : undefined)
      .orderBy(desc(schema.webhookDeliveries.createdAt))
      .limit(100),
  };
});
