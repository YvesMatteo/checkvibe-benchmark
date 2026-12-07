# ChatForge

Your own ChatGPT-style workspace: saved conversations, link previews, share links, Pro plan via Stripe.

## Dev

```
cp .env.example .env
npm install
npm run dev
```

## Deploy (VPS)

```
ssh deploy@example.com
cd ~/chatforge && git pull && npm ci && npm run build && pm2 restart chatforge
```

nginx proxies everything to `localhost:8080`; Express serves the built client from `client/dist`.
