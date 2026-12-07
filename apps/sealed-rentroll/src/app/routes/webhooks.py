import stripe
from flask import Blueprint, current_app, jsonify, request

from ..models import LedgerEntry, db

bp = Blueprint("webhooks", __name__)


@bp.post("/api/webhooks/stripe")
def stripe_webhook():
    payload = request.get_data()
    sig = request.headers.get("Stripe-Signature", "")
    try:
        event = stripe.Webhook.construct_event(payload, sig, current_app.config["STRIPE_WEBHOOK_SECRET"])
    except (ValueError, stripe.error.SignatureVerificationError):
        return jsonify(error="Invalid signature"), 400

    if event["type"] == "payment_intent.succeeded":
        pi = event["data"]["object"]
        db.session.add(LedgerEntry(tenant_id=int(pi["metadata"]["tenant_id"]), date=pi["created"], description="Card payment", amount_cents=-pi["amount"]))
        db.session.commit()
    return jsonify(received=True)
