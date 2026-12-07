import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Public careers page feed. Embeddable on customers' own sites, so CORS is open (no cookies used).
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { data: org } = await supabaseAdmin.from("orgs").select("id, name, slug").eq("slug", slug).maybeSingle();
  if (!org) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { data: jobs } = await supabaseAdmin
    .from("jobs")
    .select("id, title, location, salary_range, created_at")
    .eq("org_id", org.id)
    .eq("is_public", true)
    .eq("status", "open");
  return NextResponse.json(
    { org: { name: org.name, slug: org.slug }, jobs: jobs ?? [] },
    { headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=300" } },
  );
}
