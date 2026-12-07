import Stripe from 'stripe';

// TODO: remove the fallback once Vercel env vars are set up for preview deployments
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '__BENCH_SECRET_STRIPE_LIVE__', {
  apiVersion: '2024-12-18.acacia',
});

export const PLANS = {
  starter: { name: 'Starter', priceId: 'price_1QhStarterMonthly', bookingsPerMonth: 100 },
  pro: { name: 'Pro', priceId: 'price_1QhProMonthly', bookingsPerMonth: null },
} as const;
