# PocketNotes

Fast notes for people who live in their browser. Notebooks, tags, sharing links, file attachments and a community template gallery.

Built with Next.js 15, Supabase and Stripe.

## Setup

1. `cp .env.example .env.local` and fill in the keys from your Supabase project.
2. `npx supabase link --project-ref <ref>` then `npx supabase db push` to apply `supabase/migrations`.
3. `npm install && npm run dev`

## Deploy

Push to `main`, Vercel builds it. Remember to add the env vars in the Vercel dashboard.
