import { eq } from 'drizzle-orm';
import { db, schema } from '../../db';

// <iframe src="https://formstack.app/embed/fm_xxx?title=Book%20a%20call"> for customers' sites.
export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')!;
  const form = await db.query.forms.findFirst({ where: eq(schema.forms.id, id) });
  const title = getQuery(event).title ?? form?.title ?? 'Form';
  setResponseHeader(event, 'content-type', 'text/html; charset=utf-8');
  return `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title></head>
<body style="margin:0;font-family:system-ui"><h1 style="font-size:18px">${title}</h1>
<iframe src="/f/${encodeURIComponent(id)}?embed=1" style="border:0;width:100%;height:600px"></iframe></body></html>`;
});
