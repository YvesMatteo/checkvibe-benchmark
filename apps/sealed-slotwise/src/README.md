# Slotwise

Booking pages for small service businesses. Clients pick a service and a time, fill in the intake form and get a confirmation email. Owners see bookings, clients and revenue in the dashboard.

Built with Next.js 15 (app router) and Supabase.

## Setup

1. Create a Supabase project and run the migrations: `npx supabase db push`
2. Copy `.env.example` to `.env.local` and fill in the keys from the Supabase dashboard (Settings > API)
3. `npm install && npm run dev`

## Structure

- `app/book/[slug]` public booking page for each business
- `app/dashboard` owner dashboard (protected by `middleware.ts`)
- `app/api` route handlers (receipts, profile, Stripe webhook)
- `supabase/migrations` schema, RLS policies, RPCs, storage buckets
