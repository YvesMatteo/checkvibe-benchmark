import { redirect } from '@sveltejs/kit';
import { sql } from '$lib/server/sql';

export async function load({ locals }) {
	if (!locals.user) redirect(303, '/login?redirectTo=/admin');

	const workspaces = await sql`
		select w.id, w.name, w.slug, w.plan, w.stripe_customer_id, u.email as owner_email,
		       (select count(*) from memberships m where m.workspace_id = w.id)::int as members
		  from workspaces w join users u on u.id = w.owner_id
		 order by w.created_at desc`;
	const signups = await sql`select id, email, name, role, last_login_ip, created_at from users order by created_at desc limit 100`;

	return { workspaces, signups };
}
