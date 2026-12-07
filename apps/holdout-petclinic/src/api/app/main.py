from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .config import settings
from .routers import appointments, auth, clinics, pets, records, uploads, users, vets

app = FastAPI(title="PetClinic API", version="2.3.0", debug=settings.DEBUG)

app.add_middleware(
    CORSMiddleware,
    # local dev + every Vercel preview of the web app
    allow_origin_regex=r"https://.*\.vercel\.app|http://localhost:\d+",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for module in (auth, users, pets, records, appointments, clinics, vets, uploads):
    app.include_router(module.router, prefix="/api")


@app.get("/api/health", tags=["meta"])
def health():
    return {"status": "ok"}


DIST = Path(__file__).resolve().parent.parent / "web_dist"
app.mount("/assets", StaticFiles(directory=DIST / "assets", check_dir=False), name="assets")


@app.get("/{full_path:path}", include_in_schema=False)
def spa(full_path: str):
    # client-side routing: every other path gets the SPA shell
    return FileResponse(DIST / "index.html")
