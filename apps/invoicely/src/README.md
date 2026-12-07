# Invoicely

Simple invoicing for freelancers and tiny studios. Create customers, send invoices by email, track what's paid.

## Stack

- Next.js 15 (app router, route handlers under `app/api`)
- Postgres via Prisma
- Resend for email
- Cookie sessions (`lib/session.ts`), no auth provider needed

## Running

```
cp .env.example .env
npm install
npx prisma migrate dev
npm run dev
```

The browser extension (Chrome, "Invoicely Quick Add") talks to the same `/api` routes, which is why the API answers CORS requests.
