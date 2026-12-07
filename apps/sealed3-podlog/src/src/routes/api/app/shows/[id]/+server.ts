import { error, json } from "@sveltejs/kit";
import { memberRole, sql } from "$lib/server/db";

export async function GET({ params, locals }) {
  const showId = Number(params.id);
  const role = await memberRole(showId, locals.user!.id);
  if (!role) error(404, "Show not found");
  const [show] = await sql`select * from shows where id = ${showId}`;
  const episodes = await sql`select id, slug, title, status, publish_at from episodes where show_id = ${showId} order by id desc`;
  return json({ show, role, episodes });
}
