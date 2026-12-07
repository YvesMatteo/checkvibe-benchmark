# Makerloft

A marketplace for handmade stuff. Makers list items, buyers message them and check out with Stripe.

## Dev

```
npm install
cp .env.example .env.local
npm run dev
```

Database lives in Supabase, migrations are in `supabase/migrations` (apply with `supabase db push`).

The Shopify embed (`/embed`) runs inside the shop's iframe, so auth cookies are `SameSite=None`.

Admin moderation page is `/admin`, it asks for the admin key once and keeps it in localStorage.
