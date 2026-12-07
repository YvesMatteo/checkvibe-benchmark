const k="__BENCH_SECRET_STRIPE_PUBLISHABLE__";let s;const g=()=>s??=import("https://js.stripe.com/v3/").then(()=>window.Stripe(k));export{g as getStripe};
