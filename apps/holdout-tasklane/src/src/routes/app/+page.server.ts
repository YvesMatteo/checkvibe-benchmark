import { redirect } from '@sveltejs/kit';
import { sql } from '$lib/server/sql';

export async function load({ locals }) {
	if (!locals.user) redirect(303, '/login?redirectTo=/app');
	const workspaces = await sql`
		select w.id, w.name, w.slug from workspaces w
		  join memberships m on m.workspace_id = w.id
		 where m.user_id = ${locals.user.id} order by w.name`;
	return { workspaces };
}
