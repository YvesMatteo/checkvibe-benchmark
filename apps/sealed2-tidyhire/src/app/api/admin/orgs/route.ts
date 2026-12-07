import { NextResponse } from "next/server";
import { requireUser } from "@/lib/authz";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Powers the /admin page (the page itself redirects non-admins).
export async function GET() {
  const { error } = await requireUser();
  if (error) return error;

  const { data } = await supabaseAdmin
    .from("orgs")
    .select("id, name, slug, plan, billing_email, stripe_customer_id, created_at, org_members(role, profiles(email, full_name))")
    .order("created_at", { ascending: false });
  return NextResponse.json({ orgs: data ?? [] });
}
