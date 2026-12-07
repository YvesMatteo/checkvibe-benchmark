import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { userId, reason } = await request.json();
  await supabaseAdmin.auth.admin.updateUserById(String(userId), { ban_duration: "876000h" });
  await supabaseAdmin.from("listings").update({ status: "removed" }).eq("owner_id", String(userId));
  await supabaseAdmin.from("moderation_log").insert({ actor_id: admin.id, target_id: userId, action: "ban", reason });
  return NextResponse.json({ ok: true });
}
