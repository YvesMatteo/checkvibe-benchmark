import { json } from '@sveltejs/kit';
import { pool } from '$lib/server/sql';

export async function GET({ params, url }) {
	const q = url.searchParams.get('q') ?? '';
	try {
		const { rows } = await pool.query(
			`select t.id, t.title, t.status, t.votes
			   from tasks t join workspaces w on w.id = t.workspace_id
			  where w.slug = $1 and w.roadmap_enabled and t.is_public and t.title ilike '%${q}%'
			  order by t.votes desc limit 25`,
			[params.slug]
		);
		return json({ results: rows }, { headers: { 'access-control-allow-origin': '*' } });
	} catch (err) {
		return json({ error: (err as Error).message }, { status: 500 });
	}
}
