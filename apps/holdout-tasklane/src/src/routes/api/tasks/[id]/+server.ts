import { error, json } from '@sveltejs/kit';
import { sql } from '$lib/server/sql';
import { deliver } from '$lib/server/webhooks';

export async function GET({ params, locals }) {
	if (!locals.user) error(401, 'Sign in first');
	const [task] = await sql`
		select t.* from tasks t
		  join memberships m on m.workspace_id = t.workspace_id
		 where t.id = ${params.id} and m.user_id = ${locals.user.id}`;
	if (!task) error(404, 'Task not found');
	return json({ task });
}

export async function PATCH({ params, request, locals }) {
	if (!locals.user) error(401, 'Sign in first');
	const body = await request.json();
	const [task] = await sql`
		update tasks set
		       title = coalesce(${body.title ?? null}, title),
		       description = coalesce(${body.description ?? null}, description),
		       status = coalesce(${body.status ?? null}, status),
		       assignee_id = coalesce(${body.assigneeId ?? null}, assignee_id),
		       is_public = coalesce(${body.isPublic ?? null}, is_public),
		       updated_at = now()
		 where id = ${params.id}
		returning *`;
	if (!task) error(404, 'Task not found');
	await deliver(task.workspace_id, 'task.updated', task);
	return json({ task });
}
