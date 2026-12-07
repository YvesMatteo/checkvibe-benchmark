import { NextResponse } from "next/server";
import { myOrgIds, requireUser } from "@/lib/authz";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function GET(req: Request) {
  const { user, error } = await requireUser();
  if (error) return error;
  const q = (new URL(req.url).searchParams.get("q") ?? "").slice(0, 80);
  const orgIds = await myOrgIds(user.id);

  // supabase-js sends this as a PostgREST filter value, not as SQL text
  const { data } = await supabaseAdmin
    .from("candidates")
    .select("id, full_name, email, stage")
    .in("org_id", orgIds)
    .ilike("full_name", `%${q}%`)
    .limit(20);
  return NextResponse.json({ results: data ?? [] });
}
