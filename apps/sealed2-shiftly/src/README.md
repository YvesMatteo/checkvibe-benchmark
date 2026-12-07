# Shiftly

Rotas, time off and payslips for small shops (bakeries, garages, salons).

- `server/` Express API (sessions in Postgres via connect-pg-simple, Prisma for data)
- `client/` React + Vite SPA, built into `client/dist` and served by Express

## Dev

```
cp .env.example .env
npm install
npx prisma migrate dev
npm run dev
```

Deployed on Render as one web service (`npm run build && npm start`).
