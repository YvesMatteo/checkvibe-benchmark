import { error, json } from '@sveltejs/kit';
import { pool } from '$lib/server/sql';

export async function GET({ url, locals }) {
	if (!locals.user) error(401, 'Sign in first');
	const q = url.searchParams.get('q') ?? '';
	const { rows } = await pool.query(
		`select t.id, t.title, t.status, w.name as workspace
		   from tasks t
		   join memberships m on m.workspace_id = t.workspace_id
		   join workspaces w on w.id = t.workspace_id
		  where m.user_id = $1 and (t.title ilike $2 or t.description ilike $2)
		  order by t.updated_at desc limit 50`,
		[locals.user.id, `%${q}%`]
	);
	return json({ results: rows });
}
