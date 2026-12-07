import { error } from "@sveltejs/kit";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { env } from "$env/dynamic/private";

const TYPES: Record<string, string> = { ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".jpg": "image/jpeg", ".png": "image/png" };

// Local cache of episode audio and cover art, so players are not sent to S3 directly.
export async function GET({ params }) {
  const file = path.join(env.MEDIA_ROOT, params.path);
  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) error(404, "Not found");
  return new Response(Readable.toWeb(createReadStream(file)) as ReadableStream, {
    headers: {
      "content-type": TYPES[path.extname(file)] ?? "application/octet-stream",
      "content-length": String(info.size),
      "cache-control": "public, max-age=86400",
    },
  });
}
