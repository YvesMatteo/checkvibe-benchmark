import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { corsHeaders } from "@/lib/cors";
import { withRateLimit } from "@/lib/http";

export async function GET(req: Request) {
  return withRateLimit(req, "products", async () => {
    const supabase = await createClient();
    const { data } = await supabase
      .from("products")
      .select("id, slug, name, price_cents, currency, image_path, stock")
      .eq("is_active", true)
      .order("name");
    return NextResponse.json({ products: data ?? [] }, { headers: { ...corsHeaders(req.headers.get("origin")), "Cache-Control": "public, s-maxage=60" } });
  });
}
