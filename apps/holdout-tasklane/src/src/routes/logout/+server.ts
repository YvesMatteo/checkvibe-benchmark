import { redirect } from '@sveltejs/kit';

export function GET({ cookies, url }) {
	cookies.delete('tl_session', { path: '/' });
	const next = url.searchParams.get('next') || '/';
	redirect(303, next.startsWith('/') ? next : '/');
}
