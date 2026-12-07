import { NextResponse } from "next/server";
import { requireUser } from "@/lib/authz";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function GET() {
  const { user, error } = await requireUser();
  if (error) return error;
  const { data: profile } = await supabaseAdmin.from("profiles").select("id, email, full_name, role").eq("id", user.id).single();
  const { data: orgs } = await supabaseAdmin
    .from("org_members")
    .select("role, orgs(id, name, slug)")
    .eq("user_id", user.id);
  return NextResponse.json({ profile, orgs });
}
