import { error, json } from '@sveltejs/kit';
import { sql } from '$lib/server/sql';

export async function DELETE({ params, locals }) {
	if (!locals.user) error(401, 'Sign in first');
	const [me] = await sql`select role from memberships where workspace_id = ${params.id} and user_id = ${locals.user.id}`;
	if (me?.role !== 'owner') error(403, 'Only the workspace owner can remove members');
	if (params.userId === locals.user.id) error(400, 'Transfer ownership before leaving');
	await sql`delete from memberships where workspace_id = ${params.id} and user_id = ${params.userId}`;
	return json({ ok: true });
}
