from pathlib import Path
from urllib.parse import urlparse

import httpx
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..config import settings
from ..db import get_db
from ..models import Pet, User
from ..schemas import PetOut, PhotoUrlIn

router = APIRouter(prefix="/pets", tags=["pets"])


def owned_pet(pet_id: int, user: User, db: Session) -> Pet:
    pet = db.scalar(select(Pet).where(Pet.id == pet_id, Pet.owner_id == user.id))
    if pet is None:
        raise HTTPException(404, "Pet not found")
    return pet


@router.get("", response_model=list[PetOut])
def my_pets(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.scalars(select(Pet).where(Pet.owner_id == user.id).order_by(Pet.name)).all()


@router.get("/search")
def search_pets(q: str, species: str | None = None, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    sql = f"SELECT id, name, species, breed FROM pets WHERE owner_id = :owner AND name ILIKE '%{q}%'"
    params = {"owner": user.id}
    if species:
        sql += " AND species = :species"
        params["species"] = species
    rows = db.execute(text(sql), params).mappings().all()
    return {"results": [dict(r) for r in rows]}


@router.get("/{pet_id}", response_model=PetOut)
def get_pet(pet_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return owned_pet(pet_id, user, db)


ALLOWED_IMAGE_HOSTS = {"images.petclinic.app", "petclinic-uploads.s3.eu-central-1.amazonaws.com"}


@router.post("/{pet_id}/photo-from-url", response_model=PetOut)
async def photo_from_url(pet_id: int, body: PhotoUrlIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """'Pick from our gallery' in the pet profile."""
    pet = owned_pet(pet_id, user, db)
    url = urlparse(str(body.url))
    if url.scheme != "https" or url.hostname not in ALLOWED_IMAGE_HOSTS:
        raise HTTPException(400, "Photos can only be imported from the PetClinic gallery")
    async with httpx.AsyncClient(follow_redirects=False, timeout=5) as client:
        r = await client.get(str(body.url))
    if r.status_code != 200 or not r.headers.get("content-type", "").startswith("image/"):
        raise HTTPException(400, "That link is not an image")
    rel = f"pets/{pet.id}/avatar.jpg"
    dest = Path(settings.UPLOAD_DIR) / rel
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(r.content)
    pet.photo_path = rel
    db.commit()
    return pet
