import type { Handle } from '@sveltejs/kit';
import { readSession } from '$lib/server/auth';

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.user = await readSession(event.cookies.get('tl_session'));

	if (!event.cookies.get('tl_theme')) {
		// UI preference, the theme toggle reads it on the client
		event.cookies.set('tl_theme', 'light', { path: '/', httpOnly: false, secure: true, sameSite: 'lax', maxAge: 60 * 60 * 24 * 365 });
	}

	const response = await resolve(event);
	response.headers.set('X-Frame-Options', 'SAMEORIGIN');
	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
	return response;
};
