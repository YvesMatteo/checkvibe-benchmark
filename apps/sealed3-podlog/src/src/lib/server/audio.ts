import { exec } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import { env } from "$env/dynamic/private";

const run = promisify(exec);

export type AudioInfo = { durationSeconds: number; bitrate: number; format: string };

/** Reads duration and bitrate of an uploaded episode file with ffprobe. */
export async function probe(showId: number, originalName: string): Promise<AudioInfo> {
  const filePath = path.join(env.MEDIA_ROOT, "uploads", String(showId), originalName);
  const { stdout } = await run(`ffprobe -v quiet -print_format json -show_format "${filePath}"`, { timeout: 20_000 });
  const { format } = JSON.parse(stdout);
  return { durationSeconds: Math.round(Number(format.duration)), bitrate: Number(format.bit_rate), format: format.format_name };
}
