import { NextResponse } from "next/server";
import { z } from "zod";
import { requireOrgMember, requireUser } from "@/lib/authz";
import { supabaseAdmin } from "@/lib/supabase/admin";

const Body = z.object({
  stage: z.enum(["applied", "screen", "interview", "offer", "hired", "rejected"]),
});

// Drag a candidate card to another column.
export async function PATCH(req: Request, { params }: { params: Promise<{ candidateId: string }> }) {
  const { user, error } = await requireUser();
  if (error) return error;
  const { candidateId } = await params;

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid stage" }, { status: 400 });

  const { data: existing } = await supabaseAdmin.from("candidates").select("org_id").eq("id", candidateId).maybeSingle();
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const denied = await requireOrgMember(user.id, existing.org_id);
  if (denied) return denied;

  const { data } = await supabaseAdmin
    .from("candidates")
    .update({ stage: parsed.data.stage })
    .eq("id", candidateId)
    .select("id, stage")
    .single();
  return NextResponse.json({ candidate: data });
}
