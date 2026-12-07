import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Public catalogue for the map view.
export async function GET(request: NextRequest) {
  const category = request.nextUrl.searchParams.get("category");
  const supabase = await createClient();
  let query = supabase
    .from("listings")
    .select("id, title, category, neighbourhood, deposit_cents, photo_path")
    .eq("status", "active")
    .limit(100);
  if (category) query = query.eq("category", category);
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: "Could not load listings" }, { status: 500 });
  return NextResponse.json({ listings: data }, { headers: { "cache-control": "public, s-maxage=60" } });
}
