import postgres from "postgres";
import { env } from "$env/dynamic/private";

export const sql = postgres(env.DATABASE_URL, { max: 10, idle_timeout: 20 });

export type Episode = {
  id: number;
  show_id: number;
  slug: string;
  title: string;
  show_notes: string | null;
  private_notes: string | null;
  audio_path: string | null;
  status: "draft" | "scheduled" | "published";
};

export async function publishedEpisode(showSlug: string, episodeSlug: string) {
  const [row] = await sql<Episode[]>`
    select e.* from episodes e join shows s on s.id = e.show_id
    where s.slug = ${showSlug} and e.slug = ${episodeSlug} and e.status = 'published'
  `;
  return row ?? null;
}

export async function searchEpisodes(q: string) {
  return sql<Episode[]>`
    select e.id, e.slug, e.title, s.slug as show_slug from episodes e join shows s on s.id = e.show_id
    where e.status = 'published' and e.title ilike ${"%" + q + "%"}
    order by e.publish_at desc limit 30
  `;
}

export async function memberRole(showId: number, userId: number) {
  const [row] = await sql<{ role: string }[]>`select role from show_members where show_id = ${showId} and user_id = ${userId}`;
  return row?.role ?? null;
}
