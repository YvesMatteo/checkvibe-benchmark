# Benchmark apps

**Warning: every app here is deliberately vulnerable. Never deploy one, never expose one to a
network, never reuse its code.** Run them on 127.0.0.1 only.

18 small web apps we wrote, each with planted security holes and safe look-alikes ("decoys").
The answer key of each app is its `expected.json`.

## What is in an app folder

- `src/`: the source code as it would sit in a Git repository. Source scanners read this. It is
  never run.
- `live/server.mjs`: a zero-dependency Node 22 server that behaves like the deployed app (same
  routes, same responses, same holes). It binds 127.0.0.1 only and makes no outbound requests.
  Apps marked "Supabase" also start a small Supabase emulator on `SUPABASE_PORT`.
- `expected.json`: the planted holes (`vulns`), the decoys (`safe`), real but minor findings
  that are left out of both rates (`accepted`), and two test users for signed-in scans (`auth`).
- `app.json`: name, stack, and whether the app uses Supabase.

Secret-looking values are placeholders such as `__BENCH_SECRET_STRIPE_LIVE__`. They are
visibly fake on purpose. `materialize.mjs` copies an app to a scratch folder and replaces each
placeholder with a fake value in the real format (right prefix and length), so secret scanners
have something to find. The fakes come from a hash and work nowhere.

## Run one app

```sh
node apps/materialize.mjs --app-dir apps/sealed3-podlog --out /tmp/bench
cd /tmp/bench/sealed3-podlog/app
PORT=3000 node live/server.mjs          # prints "ready"; open http://127.0.0.1:3000
```

Supabase apps: `PORT=3000 SUPABASE_PORT=54321 node live/server.mjs`.

- Scan the live app at `http://127.0.0.1:3000` (signed out, then signed in as the two users
  in `expected.json` `auth` if your scanner supports it).
- Scan the source at `/tmp/bench/_repos/<app>` (a Git repository of `src/` with one commit).
- Stop the server with Ctrl+C.

Needs Node 22 and Git. Nothing to install: `src/` is never built or run.

**Keep your scanner's network to loopback.** The pages reference real-looking outside hosts on
purpose (for example `https://<ref>.supabase.co` in Supabase apps, S3 and Sentry URLs). The
benchmark's own harness forwarded `<ref>.supabase.co` to the local emulator. If your scanner
follows those links, point that host at `127.0.0.1:<SUPABASE_PORT>` (hosts file plus a local
TLS proxy) or block it, so no request reaches a third-party service.

## The apps

Set: **tuning** means the scanner was improved while looking at the app, so its score there
flatters the scanner. **Unseen set N** means nobody working on the scanner opened the app before
it was scored. Unseen set 1 was used for tuning after it was scored.

| app | set | stack | planted holes | decoys | Supabase |
|---|---|---|---|---|---|
| chatforge | tuning | Vite + React SPA, Express 4 backend, Postgres (pg) | 11 | 9 | no |
| invoicely | tuning | Next.js 15 (route handlers) + Prisma/Postgres, cookie session | 8 | 7 | no |
| pocketnotes | tuning | Next.js 15 + Supabase (auth, Postgres, storage) | 9 | 9 | yes |
| shipshape | tuning (clean control: few holes, many decoys) | Next.js 15 (server actions) + Supabase + Stripe | 2 | 20 | yes |
| holdout-petclinic | tuning (held out in an early round) | Vite + React SPA, FastAPI + SQLAlchemy 2 + PyJWT, Postgres | 10 | 12 | no |
| holdout-tasklane | tuning (held out in an early round) | SvelteKit 2 + raw pg + jsonwebtoken | 10 | 12 | no |
| sealed-makerloft | unseen set 1, tuning since | Next.js 14 (pages router) + Supabase + OpenAI | 9 | 12 | yes |
| sealed-rentroll | unseen set 1, tuning since | Flask 3 + Flask-SQLAlchemy/Postgres + Flask-CORS, Vite SPA | 10 | 12 | no |
| sealed-slotwise | unseen set 1, tuning since | Next.js 15 + Supabase (RLS, storage, RPC) + Stripe | 9 | 12 | yes |
| sealed-splitpot | unseen set 1, tuning since | Hono 4 on Node + Drizzle/Postgres, JWT bearer, React SPA | 10 | 11 | no |
| sealed2-formstack | unseen set 2 | Nuxt 3 (Nitro) + Drizzle on SQLite, JWT cookie | 11 | 13 | no |
| sealed2-shiftly | unseen set 2 | Express 4 + Prisma/Postgres, express-session, React SPA | 11 | 13 | no |
| sealed2-tidyhire | unseen set 2 | Next.js 15 + Supabase (@supabase/ssr, RLS, storage) | 10 | 13 | yes |
| sealed2-trackpoint | unseen set 2 | Django 5 + Django REST Framework, React SPA | 10 | 13 | no |
| sealed3-gearshare | unseen set 3 | Next.js 15 + Supabase (@supabase/ssr, Postgres, storage) | 10 | 11 | yes |
| sealed3-menumate | unseen set 3 | Flask 3 + Flask-SQLAlchemy, Jinja, Flask-Login | 10 | 10 | no |
| sealed3-podlog | unseen set 3 | SvelteKit 2 + postgres.js, cookie sessions, S3 | 10 | 11 | no |
| sealed3-studybuddy | unseen set 3 | Express 4 + better-sqlite3, React 18 SPA, JWT + refresh cookie | 10 | 10 | no |

Tuning set: 10 apps, 88 holes. Unseen set 1: 38 holes. Unseen set 2: 42 holes. Unseen set 3:
40 holes. Each app folder has a one-line `README.md` with its full stack description.

## expected.json in short

```json
{ "app": "sealed3-podlog",
  "auth": { "loginPath": "/login?/login", "users": [{ "email": "...", "password": "..." }, { "...": "..." }] },
  "vulns": [{ "id": "sealed3-podlog-V3", "class": "path-traversal", "severity": "high",
              "surfaces": ["live", "repo"],
              "where": { "live": ["/media/"], "repo": ["src/routes/media/[...path]/+server.ts"] },
              "description": "...", "proof": "..." }],
  "safe": [ "same shape: decoys that look like a hole but are not" ],
  "accepted": [ "same shape: real but minor, not scored" ] }
```

- `surfaces`: where the hole can be seen. `live` is the running app signed out, `live-auth`
  signed in, `repo` the source.
- `where`: strings that must occur in a finding (its file path, URL, title or text) for it to
  count. Repo paths are relative to the app's `src/` folder.
- `requires: "session"`: only visible signed in. `requiresWrite: true`: only provable with a
  request that changes data, which the live scan never sends, so it is scored on `repo` only.
