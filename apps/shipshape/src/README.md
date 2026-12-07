# Shipshape

Outdoor gear shop. Next.js 15 + Supabase + Stripe Checkout.

- Catalogue is public; cart, checkout and order history need an account.
- Admins (profiles.role = 'admin') manage orders and prices under `/admin`.
- All tables have RLS; the service-role client is only used in `lib/supabase/admin.ts` (server-only) for webhooks and admin tasks.
- Security headers + nonce-based CSP are set in `middleware.ts` and `next.config.ts`.

```
cp .env.example .env.local
npm install
npx supabase db push
npm run dev
```
