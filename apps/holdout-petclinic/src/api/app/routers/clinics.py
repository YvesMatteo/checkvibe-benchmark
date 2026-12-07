from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Clinic

router = APIRouter(prefix="/clinics", tags=["clinics"])


@router.get("")
def list_clinics(db: Session = Depends(get_db)):
    return [{"slug": c.slug, "name": c.name, "address": c.address, "phone": c.phone} for c in db.scalars(select(Clinic))]


@router.get("/{slug}/hours")
def clinic_hours(slug: str, db: Session = Depends(get_db)):
    clinic = db.scalar(select(Clinic).where(Clinic.slug == slug))
    return {"clinic": clinic.name, "hours": clinic.hours}
