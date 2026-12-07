# TaskLane

Kanban for small teams. SvelteKit + Postgres, deployed on Render.

## Local setup

```sh
cp .env.example .env      # fill in JWT_SECRET and your own keys
npm install
npm run migrate
npm run dev
```

## Integration API

Create a personal token under Settings -> API. Then:

```sh
curl https://tasklane.app/api/v1/tasks \
  -H "Authorization: Bearer <your token>"
```

## Public roadmaps

Any workspace can publish a roadmap at `/roadmap/<slug>`. Only tasks with
"Show on roadmap" ticked are returned by `/api/public/roadmap/<slug>`.
