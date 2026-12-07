import { NextResponse } from "next/server";
import { requireUser } from "@/lib/authz";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Candidate detail for the side panel. Ids are UUIDs so they can't be guessed.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireUser();
  if (error) return error;

  const { id } = await params;
  const { data: candidate } = await supabaseAdmin
    .from("candidates")
    .select("*, jobs(title), interview_notes(id, body, score, created_at)")
    .eq("id", id)
    .maybeSingle();

  if (!candidate) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ candidate });
}
