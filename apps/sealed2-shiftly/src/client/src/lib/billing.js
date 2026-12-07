import { loadStripe } from '@stripe/stripe-js';

// publishable key: safe in the browser
export const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);
