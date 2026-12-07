import { fail, redirect } from '@sveltejs/kit';
import { sql } from '$lib/server/sql';
import { mintApiToken } from '$lib/server/auth';

export async function load({ locals }) {
	if (!locals.user) redirect(303, '/login?redirectTo=/app/settings');
	const owned = await sql`select id, name, slug from workspaces where owner_id = ${locals.user.id}`;
	return { owned };
}

export const actions = {
	createToken: async ({ locals, request }) => {
		if (!locals.user) redirect(303, '/login');
		const workspaceId = String((await request.formData()).get('workspaceId'));
		const [m] = await sql`select 1 from memberships where workspace_id = ${workspaceId} and user_id = ${locals.user.id}`;
		if (!m) return fail(403, { message: 'Not a member of that workspace' });
		return { token: mintApiToken(locals.user.id, workspaceId) };
	},

	deleteWorkspace: async ({ locals, request }) => {
		if (!locals.user) redirect(303, '/login');
		const id = String((await request.formData()).get('workspaceId'));
		const [ws] = await sql`select id from workspaces where id = ${id} and owner_id = ${locals.user.id}`;
		if (!ws) return fail(403, { message: 'Only the owner can delete a workspace' });
		await sql`delete from workspaces where id = ${id}`;
		redirect(303, '/app');
	}
};
