from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from ..db import get_db

router = APIRouter(prefix="/vets", tags=["vets"])

SORTS = {"name": "v.full_name", "rating": "v.rating DESC", "experience": "v.years_experience DESC"}


@router.get("")
def list_vets(species: str | None = None, sort: str = "name", db: Session = Depends(get_db)):
    """Public vet directory on the marketing site."""
    order_by = SORTS.get(sort, SORTS["name"])
    sql = f"""
        SELECT v.id, v.full_name, v.bio_html, v.specialties, v.rating, c.slug AS clinic
          FROM vets v JOIN clinics c ON c.id = v.clinic_id
         WHERE (CAST(:species AS text) IS NULL OR :species = ANY(v.specialties))
         ORDER BY {order_by}
    """
    return [dict(r) for r in db.execute(text(sql), {"species": species}).mappings()]
