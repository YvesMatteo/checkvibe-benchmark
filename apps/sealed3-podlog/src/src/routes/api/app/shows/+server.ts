import { json } from "@sveltejs/kit";
import { sql } from "$lib/server/db";

export async function GET({ locals }) {
  const shows = await sql`
    select s.id, s.slug, s.title, m.role from shows s join show_members m on m.show_id = s.id
    where m.user_id = ${locals.user!.id} order by s.title
  `;
  return json({ shows });
}
