# Formstack

Forms for small businesses. Build a form, share `/f/<id>`, get submissions by email or webhook, embed it anywhere.

- Nuxt 3 full-stack: API in `server/api`, extra server routes in `server/routes`
- SQLite via Drizzle (`server/db/schema.ts`), file at `./data/formstack.db`
- Auth: JWT in the `fs_token` cookie

```
cp .env.example .env
npm install
npm run db:migrate
npm run dev
```

Deployed on a Hetzner box behind Caddy with `npm run build && npm start`.
