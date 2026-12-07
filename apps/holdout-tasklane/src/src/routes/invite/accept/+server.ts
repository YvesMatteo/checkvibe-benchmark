import { error, redirect } from '@sveltejs/kit';
import { sql } from '$lib/server/sql';
import { safeNext } from '$lib/server/redirect';

export async function GET({ url, locals }) {
	const next = safeNext(url.searchParams.get('next'), url.origin);
	if (!locals.user) redirect(303, `/login?redirectTo=${encodeURIComponent(url.pathname + url.search)}`);

	const token = url.searchParams.get('token') ?? '';
	const [invite] = await sql`delete from invites where token = ${token} and email = ${locals.user.email} and expires_at > now() returning workspace_id`;
	if (!invite) error(400, 'This invite has expired or was meant for another email.');

	await sql`insert into memberships (workspace_id, user_id) values (${invite.workspace_id}, ${locals.user.id}) on conflict do nothing`;
	redirect(303, next);
}
