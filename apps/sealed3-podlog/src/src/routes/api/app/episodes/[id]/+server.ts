import { error, json } from "@sveltejs/kit";
import { sql } from "$lib/server/db";

// Episode editor data (drafts included).
export async function GET({ params }) {
  const [episode] = await sql`select * from episodes where id = ${Number(params.id)}`;
  if (!episode) error(404, "Episode not found");
  return json({ episode });
}
