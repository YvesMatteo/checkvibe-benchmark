import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { cartSchema } from "@/lib/validation";
import { withRateLimit, unauthorized } from "@/lib/http";

export async function GET(req: Request) {
  return withRateLimit(req, "cart", async () => {
    const { supabase, user } = await getUser();
    if (!user) return unauthorized();
    const { data } = await supabase.from("carts").select("items").eq("user_id", user.id).maybeSingle();
    return NextResponse.json({ items: data?.items ?? [] });
  });
}

export async function PUT(req: Request) {
  return withRateLimit(req, "cart", async () => {
    const { supabase, user } = await getUser();
    if (!user) return unauthorized();
    const parsed = cartSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Invalid cart" }, { status: 400 });
    await supabase.from("carts").upsert({ user_id: user.id, items: parsed.data.items });
    return NextResponse.json({ items: parsed.data.items });
  });
}
