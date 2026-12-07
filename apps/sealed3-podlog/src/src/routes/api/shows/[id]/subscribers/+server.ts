import { json } from "@sveltejs/kit";
import { sql } from "$lib/server/db";

// Subscriber list for the private-feed settings page (app/shows/[id]/subscribers).
export async function GET({ params, url }) {
  const limit = Math.min(Number(url.searchParams.get("limit") ?? 100), 500);
  const subscribers = await sql`
    select id, email, feed_token, created_at from subscribers
    where show_id = ${Number(params.id)} order by created_at desc limit ${limit}
  `;
  return json({ subscribers });
}
