/** Only same-site relative paths; "//evil.com" and "/\\evil.com" are protocol-relative in browsers. */
export function safeNext(next: string | null, fallback = "/dashboard") {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
