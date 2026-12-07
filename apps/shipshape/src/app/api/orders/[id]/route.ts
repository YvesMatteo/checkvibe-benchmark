import { NextResponse } from "next/server";
import { z } from "zod";
import { getUser } from "@/lib/supabase/server";
import { withRateLimit, unauthorized, notFound } from "@/lib/http";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return withRateLimit(req, "orders", async () => {
    const { supabase, user } = await getUser();
    if (!user) return unauthorized();
    const id = z.string().uuid().safeParse((await params).id);
    if (!id.success) return notFound();
    const { data } = await supabase
      .from("orders")
      .select("id, status, total_cents, currency, created_at, order_items(product_id, qty, unit_price_cents)")
      .eq("id", id.data)
      .eq("user_id", user.id)
      .maybeSingle();
    if (!data) return notFound();
    return NextResponse.json({ order: data });
  });
}
