import { error, json } from '@sveltejs/kit';
import { sql } from '$lib/server/sql';

// Embeddable on customers' own sites, so any origin may read it. No cookies involved.
const PUBLIC_CORS = { 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=120' };

export async function GET({ params }) {
	const [workspace] = await sql`select id, name, slug from workspaces where slug = ${params.slug} and roadmap_enabled`;
	if (!workspace) error(404, 'No public roadmap here');
	const tasks = await sql`select id, title, status, votes from tasks where workspace_id = ${workspace.id} and is_public order by votes desc`;
	return json({ workspace, tasks }, { headers: PUBLIC_CORS });
}
