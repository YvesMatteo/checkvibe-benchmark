"use client";

import { loadStripe } from "@stripe/stripe-js";

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);

export default function UpgradeButton() {
  async function upgrade() {
    const stripe = await stripePromise;
    await stripe?.redirectToCheckout({ lineItems: [{ price: "price_1QpocketPro", quantity: 1 }], mode: "subscription", successUrl: `${location.origin}/notes?upgraded=1`, cancelUrl: `${location.origin}/notes` });
  }
  return <button onClick={upgrade} className="mt-2 block text-sm text-zinc-500">Upgrade to Pro</button>;
}
