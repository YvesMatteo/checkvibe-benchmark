import { NextResponse } from "next/server";
import { z } from "zod";
import { getUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { withRateLimit, unauthorized, notFound } from "@/lib/http";

// Full address + the shipping zone for the checkout summary.
// shipping_rates is service-role only, so this reads through the admin client.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return withRateLimit(req, "addresses", async () => {
    const { user } = await getUser();
    if (!user) return unauthorized();
    const id = z.string().uuid().safeParse((await params).id);
    if (!id.success) return notFound();

    const { data: address } = await supabaseAdmin
      .from("addresses")
      .select("id, label, full_name, line1, line2, city, postal_code, country, phone")
      .eq("id", id.data)
      .maybeSingle();
    if (!address) return notFound();

    const { data: rate } = await supabaseAdmin.from("shipping_rates").select("zone, base_cents").eq("country", address.country).maybeSingle();
    return NextResponse.json({ address, shipping: rate ?? { zone: "world", base_cents: 1599 } });
  });
}
