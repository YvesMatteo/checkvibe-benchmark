import { error, json } from "@sveltejs/kit";
import { sql } from "$lib/server/db";

// Data for the embeddable player on any website; published episodes only, no cookies involved.
export async function GET({ params }) {
  const [ep] = await sql`
    select e.id, e.title, e.audio_path, s.title as show_title, s.slug as show_slug
    from episodes e join shows s on s.id = e.show_id
    where e.id = ${Number(params.episodeId)} and e.status = 'published' and s.private_feed = false
  `;
  if (!ep) error(404, "Episode not found");
  return json(ep, { headers: { "access-control-allow-origin": "*", "cache-control": "public, max-age=600" } });
}
