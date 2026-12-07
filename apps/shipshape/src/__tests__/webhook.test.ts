import { describe, expect, it } from "vitest";
import Stripe from "stripe";

// Fixture values only; Stripe's test helpers sign with whatever secret you pass.
const stripe = new Stripe("sk_test_xxxxxxxxxxxxxxxxxxxx");
const WEBHOOK_SECRET = "whsec_test_secret";

describe("stripe webhook signature", () => {
  it("accepts a correctly signed payload", () => {
    const payload = JSON.stringify({ id: "evt_test_1", object: "event", type: "checkout.session.completed" });
    const header = stripe.webhooks.generateTestHeaderString({ payload, secret: WEBHOOK_SECRET });
    expect(stripe.webhooks.constructEvent(payload, header, WEBHOOK_SECRET).id).toBe("evt_test_1");
  });

  it("rejects a tampered payload", () => {
    const payload = JSON.stringify({ id: "evt_test_1" });
    const header = stripe.webhooks.generateTestHeaderString({ payload, secret: WEBHOOK_SECRET });
    expect(() => stripe.webhooks.constructEvent(payload + " ", header, WEBHOOK_SECRET)).toThrow();
  });
});
