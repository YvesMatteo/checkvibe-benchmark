import { loadStripe } from "@stripe/stripe-js";

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);

export default function Upgrade() {
  async function checkout() {
    const stripe = await stripePromise;
    await stripe.redirectToCheckout({
      lineItems: [{ price: "price_1QStudyBuddyPremiumMonthly", quantity: 1 }],
      mode: "subscription",
      successUrl: `${location.origin}/decks?upgraded=1`,
      cancelUrl: `${location.origin}/upgrade`,
    });
  }
  return (
    <main>
      <h1>StudyBuddy Premium</h1>
      <p>Unlimited decks and AI card suggestions for 4 € a month.</p>
      <button onClick={checkout}>Upgrade</button>
    </main>
  );
}
