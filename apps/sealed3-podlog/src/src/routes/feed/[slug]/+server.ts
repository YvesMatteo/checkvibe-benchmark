import { error } from "@sveltejs/kit";
import { sql } from "$lib/server/db";

const xml = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);

// Public RSS feed that Apple Podcasts / Spotify poll.
export async function GET({ params, url }) {
  const [show] = await sql`select id, title, description from shows where slug = ${params.slug} and private_feed = false`;
  if (!show) error(404, "Feed not found");
  const episodes = await sql`select slug, title, audio_path, publish_at from episodes where show_id = ${show.id} and status = 'published' order by publish_at desc`;
  const items = episodes
    .map((e) => `<item><title>${xml(e.title)}</title><link>${url.origin}/s/${params.slug}/${e.slug}</link><enclosure url="${url.origin}/media/${xml(e.audio_path ?? "")}" type="audio/mpeg"/></item>`)
    .join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${xml(show.title)}</title><description>${xml(show.description ?? "")}</description>${items}</channel></rss>`, {
    headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "public, max-age=300" },
  });
}
