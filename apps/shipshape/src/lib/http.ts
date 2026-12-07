import { NextResponse } from "next/server";
import { limiter } from "./rate-limit";

export async function withRateLimit(req: Request, key: string, handler: () => Promise<NextResponse>) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
  const { success, limit, remaining, reset } = await limiter.limit(`${key}:${ip}`);
  const headers = {
    "X-RateLimit-Limit": String(limit),
    "X-RateLimit-Remaining": String(remaining),
    "X-RateLimit-Reset": String(Math.ceil(reset / 1000)),
  };
  if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { ...headers, "Retry-After": "60" } });
  const res = await handler();
  Object.entries(headers).forEach(([k, v]) => res.headers.set(k, v));
  return res;
}

export const unauthorized = () => NextResponse.json({ error: "Unauthorized" }, { status: 401 });
export const notFound = () => NextResponse.json({ error: "Not found" }, { status: 404 });
