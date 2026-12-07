import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { db, schema } from '../db';

const PRIVATE = [/^127\./, /^10\./, /^192\.168\./, /^172\.(1[6-9]|2\d|3[01])\./, /^169\.254\./, /^0\./, /^::1$/, /^f[cd]/i, /^fe80:/i];

/** Only public http(s) destinations; resolves the host so DNS names pointing inside are refused too. */
export async function assertPublicUrl(raw: string) {
  const url = new URL(raw);
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('webhook must be http(s)');
  const addrs = isIP(url.hostname) ? [{ address: url.hostname }] : await lookup(url.hostname, { all: true });
  if (addrs.some((a) => PRIVATE.some((re) => re.test(a.address)))) throw new Error('webhook host is not public');
  return url;
}

export async function deliverWebhook(formId: string, webhookUrl: string, payload: unknown) {
  let status: number | null = null;
  try {
    const url = await assertPublicUrl(webhookUrl);
    const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload), redirect: 'manual' });
    status = res.status;
  } catch {
    status = null;
  }
  await db.insert(schema.webhookDeliveries).values({ formId, url: webhookUrl, payload, status, createdAt: new Date().toISOString() });
}
