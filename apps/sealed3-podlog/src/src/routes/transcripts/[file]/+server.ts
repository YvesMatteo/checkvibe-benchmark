import { error } from "@sveltejs/kit";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { env } from "$env/dynamic/private";

const NAME = /^[a-z0-9-]{1,80}\.vtt$/;

export async function GET({ params }) {
  if (!NAME.test(params.file)) error(400, "Bad transcript name");
  try {
    const body = await readFile(path.join(env.MEDIA_ROOT, "transcripts", params.file), "utf8");
    return new Response(body, { headers: { "content-type": "text/vtt; charset=utf-8" } });
  } catch {
    error(404, "Transcript not found");
  }
}
