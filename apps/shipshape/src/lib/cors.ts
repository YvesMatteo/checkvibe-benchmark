const ALLOWED_ORIGINS = new Set(["https://shipshape.shop", "https://www.shipshape.shop", "https://partners.shipshape.shop"]);

export function corsHeaders(origin: string | null): Record<string, string> {
  if (!origin || !ALLOWED_ORIGINS.has(origin)) return { Vary: "Origin" };
  return { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "GET", Vary: "Origin" };
}
