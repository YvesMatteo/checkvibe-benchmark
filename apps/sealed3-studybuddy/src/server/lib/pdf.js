const { execFile } = require("child_process");
const { promisify } = require("util");

const run = promisify(execFile);

/** Plain text of an uploaded PDF, used to suggest flashcards. */
async function pdfToText(filePath) {
  const { stdout } = await run("pdftotext", ["-layout", "-enc", "UTF-8", filePath, "-"], { timeout: 15000, maxBuffer: 5 * 1024 * 1024 });
  return stdout;
}

module.exports = { pdfToText };
