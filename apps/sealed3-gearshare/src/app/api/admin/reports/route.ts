import { NextResponse } from "next/server";
import { currentUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Feeds the moderation table on /admin.
export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const { data } = await supabaseAdmin
    .from("reports")
    .select("id, reason, details, status, created_at, listing:listings(id, title, owner_id), reporter_email")
    .order("created_at", { ascending: false })
    .limit(200);
  return NextResponse.json({ reports: data ?? [] });
}
