import { NextResponse } from "next/server";
import { myOrgIds, requireUser } from "@/lib/authz";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function GET() {
  const { user, error } = await requireUser();
  if (error) return error;
  const orgIds = await myOrgIds(user.id);
  const { data } = await supabaseAdmin
    .from("candidates")
    .select("id, org_id, job_id, full_name, email, stage, created_at")
    .in("org_id", orgIds)
    .order("created_at", { ascending: false });
  return NextResponse.json({ candidates: data ?? [] });
}
