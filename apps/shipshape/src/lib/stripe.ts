import "server-only";
import Stripe from "stripe";

// Configure STRIPE_SECRET_KEY in the Vercel dashboard (e.g. sk_test_51ExampleExampleExample for preview deployments).
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2024-12-18.acacia" });
