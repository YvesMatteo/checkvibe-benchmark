import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { withRateLimit, unauthorized } from "@/lib/http";

export async function GET(req: Request) {
  return withRateLimit(req, "orders", async () => {
    const { supabase, user } = await getUser();
    if (!user) return unauthorized();
    const { data } = await supabase
      .from("orders")
      .select("id, status, total_cents, currency, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    return NextResponse.json({ orders: data ?? [] });
  });
}
