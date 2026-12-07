# Trackpoint

Client portal for small agencies. Your clients log in to see project status, tasks, shared files and invoices.

- Backend: Django 5 + DRF (`core/`), token auth (`Authorization: Bearer <token>`)
- Frontend: React + Vite (`frontend/`), built into `frontend/dist` and served by WhiteNoise

## Run locally

```
python -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python manage.py migrate
python manage.py runserver
cd frontend && npm install && npm run dev
```

Deploy: Fly.io, `fly deploy` (Dockerfile runs gunicorn).
