import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { corsHeaders } from "@/lib/cors";
import { withRateLimit, notFound } from "@/lib/http";

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  return withRateLimit(req, "products", async () => {
    const { slug } = await params;
    const supabase = await createClient();
    const { data } = await supabase.from("products").select("*").eq("slug", slug).eq("is_active", true).maybeSingle();
    if (!data) return notFound();
    return NextResponse.json({ product: data }, { headers: corsHeaders(req.headers.get("origin")) });
  });
}
