import { searchEpisodes } from "$lib/server/db";

export async function load({ url }) {
  const q = url.searchParams.get("q")?.trim() ?? "";
  return { q, results: q ? await searchEpisodes(q) : [] };
}
