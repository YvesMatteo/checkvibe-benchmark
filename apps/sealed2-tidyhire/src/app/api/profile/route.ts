import { NextResponse } from "next/server";
import { requireUser } from "@/lib/authz";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Settings form: name, avatar, notification prefs.
export async function PATCH(req: Request) {
  const { user, error } = await requireUser();
  if (error) return error;
  const body = await req.json();

  const { data, error: dbError } = await supabaseAdmin
    .from("profiles")
    .update({ ...body, updated_at: new Date().toISOString() })
    .eq("id", user.id)
    .select("id, email, full_name, role")
    .single();
  if (dbError) return NextResponse.json({ error: "Could not save" }, { status: 400 });
  return NextResponse.json({ profile: data });
}
