import { json } from '@sveltejs/kit';
import { sql } from '$lib/server/sql';
import { readApiToken } from '$lib/server/auth';

export async function GET({ request, url }) {
	const token = readApiToken(request.headers.get('authorization'));
	if (!token) return json({ error: 'missing or invalid api token' }, { status: 401 });

	const status = url.searchParams.get('status');
	const rows = status
		? await sql`select id, title, status, assignee_id, due_on from tasks where workspace_id = ${token.workspace_id} and status = ${status} order by id desc limit 100`
		: await sql`select id, title, status, assignee_id, due_on from tasks where workspace_id = ${token.workspace_id} order by id desc limit 100`;
	return json({ data: rows });
}
