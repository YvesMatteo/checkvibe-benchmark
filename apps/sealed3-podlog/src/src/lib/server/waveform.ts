import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);

/** Peaks JSON for the player's waveform, generated once per episode. */
export async function waveform(inputPath: string, outputPath: string) {
  await run("audiowaveform", ["-i", inputPath, "-o", outputPath, "--pixels-per-second", "10", "-b", "8"], { timeout: 60_000 });
}
