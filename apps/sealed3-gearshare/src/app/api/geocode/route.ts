import { NextResponse, type NextRequest } from "next/server";

// Turns a typed neighbourhood into map coordinates. Only ever talks to Mapbox.
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").slice(0, 120);
  if (!q) return NextResponse.json({ features: [] });

  const url = new URL(`https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(q)}.json`);
  url.searchParams.set("access_token", process.env.MAPBOX_TOKEN!);
  url.searchParams.set("types", "neighborhood,locality,place");
  url.searchParams.set("limit", "5");

  const res = await fetch(url, { next: { revalidate: 86400 } });
  if (!res.ok) return NextResponse.json({ features: [] }, { status: 502 });
  const body = await res.json();
  return NextResponse.json({ features: body.features.map((f: { place_name: string; center: number[] }) => ({ name: f.place_name, center: f.center })) });
}
