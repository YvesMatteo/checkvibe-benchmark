import { NextResponse, type NextRequest } from "next/server";

// Lenders paste manufacturer links into descriptions; we show a small card for them.
export async function GET(request: NextRequest) {
  const target = request.nextUrl.searchParams.get("url");
  if (!target) return NextResponse.json({ error: "url is required" }, { status: 400 });

  try {
    const res = await fetch(target, { headers: { "user-agent": "GearShareBot/1.0" }, redirect: "follow" });
    const html = await res.text();
    const title = /<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1]?.trim() ?? null;
    const image = /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)/i.exec(html)?.[1] ?? null;
    return NextResponse.json({ url: target, status: res.status, title, image, snippet: html.slice(0, 300) });
  } catch {
    return NextResponse.json({ error: "Could not fetch that link" }, { status: 502 });
  }
}
