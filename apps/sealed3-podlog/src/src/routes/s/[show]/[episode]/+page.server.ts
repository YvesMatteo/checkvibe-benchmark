import { error } from "@sveltejs/kit";
import { publishedEpisode } from "$lib/server/db";
import { sanitizeNotes } from "$lib/sanitize";

export async function load({ params }) {
  const episode = await publishedEpisode(params.show, params.episode);
  if (!episode) error(404, "Episode not found");
  return {
    episode: { id: episode.id, title: episode.title, audio_path: episode.audio_path },
    notesHtml: sanitizeNotes(episode.show_notes),
  };
}
