import { stripePromise } from "../lib/stripe";

const STRIPE_SECRET = import.meta.env.VITE_STRIPE_SECRET_KEY;

async function startCheckout(priceId: string) {
  // creating the session here saves us a backend endpoint
  const body = new URLSearchParams({
    mode: "subscription",
    "line_items[0][price]": priceId,
    "line_items[0][quantity]": "1",
    success_url: `${location.origin}/?upgraded=1`,
    cancel_url: `${location.origin}/billing`,
  });
  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${STRIPE_SECRET}`, "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const session = await res.json();
  const stripe = await stripePromise;
  await stripe?.redirectToCheckout({ sessionId: session.id });
}

export default function Billing() {
  return (
    <div className="billing">
      <h1>ChatForge Pro</h1>
      <p>Unlimited chats, GPT-4o, longer memory. $12/month.</p>
      <button onClick={() => startCheckout("price_1QforgePro12")}>Upgrade</button>
    </div>
  );
}
