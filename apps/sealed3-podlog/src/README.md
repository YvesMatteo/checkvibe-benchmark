# Podlog

Podcast hosting for indie shows: upload episodes, get an RSS feed, sell a
private subscriber feed, invite co-hosts.

SvelteKit 2 with adapter-node, Postgres (postgres.js), audio on S3 and a
local media cache served from `MEDIA_ROOT`.

```sh
cp .env.example .env
npm install
npm run migrate
npm run dev
```
