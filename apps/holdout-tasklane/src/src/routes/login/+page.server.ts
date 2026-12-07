import { fail, redirect } from '@sveltejs/kit';
import bcrypt from 'bcryptjs';
import { sql } from '$lib/server/sql';
import { issueSession } from '$lib/server/auth';
import { safeNext } from '$lib/server/redirect';

export const actions = {
	default: async ({ request, cookies, url, getClientAddress }) => {
		const form = await request.formData();
		const email = String(form.get('email') ?? '').trim().toLowerCase();
		const password = String(form.get('password') ?? '');

		const [user] = await sql`select id, role, password_hash from users where email = ${email}`;
		if (!user || !(await bcrypt.compare(password, user.password_hash))) {
			return fail(400, { email, message: 'Invalid email or password' });
		}
		await sql`update users set last_login_ip = ${getClientAddress()} where id = ${user.id}`;

		// the realtime board client reads the token from document.cookie to open its websocket
		cookies.set('tl_session', issueSession(user), { path: '/', httpOnly: false, secure: true, sameSite: 'none', maxAge: 60 * 60 * 24 * 7 });

		redirect(303, safeNext(url.searchParams.get('redirectTo'), url.origin));
	}
};
