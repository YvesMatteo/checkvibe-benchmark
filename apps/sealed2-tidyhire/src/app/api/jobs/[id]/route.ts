import { NextResponse } from "next/server";
import { requireOrgMember, requireUser } from "@/lib/authz";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireUser();
  if (error) return error;
  const { id } = await params;

  const { data: job } = await supabaseAdmin.from("jobs").select("*").eq("id", Number(id)).maybeSingle();
  if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const denied = await requireOrgMember(user.id, job.org_id);
  if (denied) return denied;
  return NextResponse.json({ job });
}
