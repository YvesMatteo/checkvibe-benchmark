import { error, json } from '@sveltejs/kit';
import { sql } from '$lib/server/sql';

export async function GET({ params, locals }) {
	if (!locals.user) error(401, 'Sign in first');
	const [comment] = await sql`
		select c.id, c.task_id, c.body, c.author_id, c.created_at
		  from comments c
		  join tasks t on t.id = c.task_id
		  join memberships m on m.workspace_id = t.workspace_id and m.user_id = ${locals.user.id}
		 where c.id = ${params.id}`;
	if (!comment) error(404, 'Comment not found');
	return json({ comment });
}
