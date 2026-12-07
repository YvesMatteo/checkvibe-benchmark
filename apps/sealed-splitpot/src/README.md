# Splitpot

Split costs with friends. Create a group, add expenses, see who owes whom. Trips can be shared read-only with a link.

## Stack

- `server/`: Hono on Node, Drizzle ORM on Postgres, JWT access tokens + refresh cookie
- `web/`: Vite + React SPA, built into `dist/` and served by the same Hono process

## Deploy

```
npm ci && npm run build
cp .env.example .env   # fill in
npm start              # behind Caddy on the VPS
```
