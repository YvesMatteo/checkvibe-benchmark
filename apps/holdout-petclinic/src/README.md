# PetClinic

Booking and medical records for small vet clinics.

- `web/` React + Vite front end. `npm run build` writes into `api/web_dist`.
- `api/` FastAPI. Serves `/api/*` and the built SPA.

## Run locally

```sh
docker compose up -d db
cd api && pip install -r requirements.txt && alembic upgrade head && uvicorn app.main:app --reload
cd web && npm install && npm run dev
```

Swagger is at http://localhost:8000/docs.

## Deploy

Fly.io, one machine. `fly deploy` builds `api/Dockerfile`, which builds the web app first.
