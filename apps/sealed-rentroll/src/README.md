# Rentroll

Tenant portal for Harbor Lane Properties. Tenants see their rent ledger and file maintenance requests, prospects browse free units, managers handle everything else.

## Run

```
python -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
cd frontend && npm ci && npm run build && cd ..
flask --app wsgi db upgrade
python wsgi.py
```

The server runs on port 8000 behind nginx. Frontend build goes to `frontend/dist` and is served by Flask.
