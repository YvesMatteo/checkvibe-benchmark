import { loadStripe } from '@stripe/stripe-js';
import { PUBLIC_STRIPE_PUBLISHABLE_KEY } from '$env/static/public';

let stripe: ReturnType<typeof loadStripe> | undefined;
export const getStripe = () => (stripe ??= loadStripe(PUBLIC_STRIPE_PUBLISHABLE_KEY));
