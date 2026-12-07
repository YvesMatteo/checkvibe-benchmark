import { sql } from "$lib/server/db";

export async function load() {
  const shows = await sql`select id, slug, title, description from shows where private_feed = false order by created_at desc limit 12`;
  return { shows };
}
