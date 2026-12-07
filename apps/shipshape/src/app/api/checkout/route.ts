import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { stripe } from "@/lib/stripe";
import { quote } from "@/lib/shipping";
import { checkoutSchema } from "@/lib/validation";
import { withRateLimit, unauthorized } from "@/lib/http";

export async function POST(req: Request) {
  return withRateLimit(req, "checkout", async () => {
    const { supabase, user } = await getUser();
    if (!user) return unauthorized();
    const parsed = checkoutSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

    const { data: address } = await supabase.from("addresses").select("id, country").eq("id", parsed.data.addressId).eq("user_id", user.id).maybeSingle();
    if (!address) return NextResponse.json({ error: "Unknown address" }, { status: 400 });

    const { data: cart } = await supabase.from("carts").select("items").eq("user_id", user.id).maybeSingle();
    const items: { productId: string; qty: number }[] = cart?.items ?? [];
    if (!items.length) return NextResponse.json({ error: "Cart is empty" }, { status: 400 });

    // prices come from the database, never from the client
    const { data: products } = await supabase.from("products").select("id, name, price_cents, weight_grams").in("id", items.map((i) => i.productId));
    const weight = items.reduce((g, i) => g + (products?.find((p) => p.id === i.productId)?.weight_grams ?? 0) * i.qty, 0);
    const shippingCents = await quote(parsed.data.carrier, address.country, weight);

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      client_reference_id: user.id,
      metadata: { addressId: address.id },
      line_items: [
        ...items.map((i) => {
          const p = products!.find((x) => x.id === i.productId)!;
          return { quantity: i.qty, price_data: { currency: "eur", unit_amount: p.price_cents, product_data: { name: p.name } } };
        }),
        { quantity: 1, price_data: { currency: "eur", unit_amount: shippingCents, product_data: { name: `Shipping (${parsed.data.carrier.toUpperCase()})` } } },
      ],
      success_url: `${process.env.NEXT_PUBLIC_SITE_URL}/account?paid=1`,
      cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL}/cart`,
    });
    return NextResponse.json({ url: session.url });
  });
}
