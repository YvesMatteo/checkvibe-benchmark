import { error } from '@sveltejs/kit';

export async function load({ fetch, params }) {
	const res = await fetch(`/api/public/roadmap/${params.slug}`);
	if (!res.ok) error(404, 'No public roadmap here');
	return res.json();
}
