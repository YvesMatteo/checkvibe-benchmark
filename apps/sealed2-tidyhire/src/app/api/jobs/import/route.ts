import { NextResponse } from "next/server";
import { requireUser } from "@/lib/authz";

// "Import from URL": paste a job ad from another board, we pull the title and text.
export async function GET(req: Request) {
  const { error } = await requireUser();
  if (error) return error;
  const target = new URL(req.url).searchParams.get("url");
  if (!target) return NextResponse.json({ error: "url is required" }, { status: 400 });

  try {
    const res = await fetch(target, { redirect: "follow", signal: AbortSignal.timeout(5000) });
    const html = await res.text();
    const title = /<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1]?.trim() ?? null;
    return NextResponse.json({ url: target, status: res.status, title, text: html.slice(0, 2000) });
  } catch (e) {
    return NextResponse.json({ error: "Could not fetch that page" }, { status: 502 });
  }
}
