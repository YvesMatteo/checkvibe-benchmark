import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import crypto from 'node:crypto';
import { sql } from './sql';

const PRIVATE = [/^10\./, /^127\./, /^169\.254\./, /^172\.(1[6-9]|2\d|3[01])\./, /^192\.168\./, /^0\./, /^::1$/, /^f[cd]/i, /^fe80:/i];

async function assertPublicHost(raw: string) {
	const url = new URL(raw);
	if (url.protocol !== 'https:') throw new Error('Webhook URLs must use https');
	const addrs = isIP(url.hostname) ? [{ address: url.hostname }] : await lookup(url.hostname, { all: true });
	if (addrs.some(({ address }) => PRIVATE.some((re) => re.test(address)))) throw new Error('Webhook URL resolves to a private address');
	return url;
}

export async function deliver(workspaceId: string, event: string, payload: unknown) {
	const hooks = await sql<{ url: string; secret: string }>`select url, secret from webhooks where workspace_id = ${workspaceId}`;
	const body = JSON.stringify({ event, payload, sentAt: new Date().toISOString() });
	for (const hook of hooks) {
		const url = await assertPublicHost(hook.url);
		const signature = crypto.createHmac('sha256', hook.secret).update(body).digest('hex');
		await fetch(url, { method: 'POST', redirect: 'error', headers: { 'content-type': 'application/json', 'x-tasklane-signature': signature }, body }).catch(() => {});
	}
}
