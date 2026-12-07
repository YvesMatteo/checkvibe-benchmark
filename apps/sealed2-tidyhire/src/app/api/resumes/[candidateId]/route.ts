import { NextResponse } from "next/server";
import { requireOrgMember, requireUser } from "@/lib/authz";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Short-lived signed link for the "Open resume" button.
export async function GET(_req: Request, { params }: { params: Promise<{ candidateId: string }> }) {
  const { user, error } = await requireUser();
  if (error) return error;
  const { candidateId } = await params;

  const { data: c } = await supabaseAdmin.from("candidates").select("org_id, resume_path").eq("id", candidateId).maybeSingle();
  if (!c?.resume_path) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const denied = await requireOrgMember(user.id, c.org_id);
  if (denied) return denied;

  const { data } = await supabaseAdmin.storage.from("resumes").createSignedUrl(c.resume_path, 60);
  return NextResponse.json({ url: data?.signedUrl });
}
