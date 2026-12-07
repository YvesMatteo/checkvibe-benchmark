import { error, fail } from "@sveltejs/kit";
import { memberRole, sql } from "$lib/server/db";
import { probe } from "$lib/server/audio";
import { waveform } from "$lib/server/waveform";
import { env } from "$env/dynamic/private";
import path from "node:path";

export async function load({ params, locals }) {
  if (!(await memberRole(Number(params.id), locals.user!.id))) error(404, "Show not found");
  return { showId: Number(params.id) };
}

export const actions = {
  // Called after the browser finished uploading to S3 and the sync job copied the file to MEDIA_ROOT.
  register: async ({ params, request, locals }) => {
    const showId = Number(params.id);
    if (!(await memberRole(showId, locals.user!.id))) return fail(404, { error: "Show not found" });
    const form = await request.formData();
    const fileName = String(form.get("fileName") ?? "");
    const title = String(form.get("title") ?? "").slice(0, 200);
    if (!fileName || !title) return fail(400, { error: "Title and file are required" });

    const info = await probe(showId, fileName);
    const audioPath = `uploads/${showId}/${fileName}`;
    await waveform(path.join(env.MEDIA_ROOT, audioPath), path.join(env.MEDIA_ROOT, audioPath + ".peaks.json"));
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const [ep] = await sql`insert into episodes (show_id, slug, title, audio_path) values (${showId}, ${slug}, ${title}, ${audioPath}) returning id`;
    return { episodeId: ep.id, durationSeconds: info.durationSeconds };
  },
};
