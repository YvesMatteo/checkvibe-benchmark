import { NextResponse } from "next/server";
import { requireOrgRole, requireUser } from "@/lib/authz";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function GET(_req: Request, { params }: { params: Promise<{ orgId: string }> }) {
  const { user, error } = await requireUser();
  if (error) return error;
  const { orgId } = await params;

  const denied = await requireOrgRole(user.id, orgId, "owner");
  if (denied) return denied;

  const { data } = await supabaseAdmin.from("orgs").select("id, plan, billing_email, stripe_customer_id").eq("id", orgId).single();
  return NextResponse.json({ billing: data });
}
