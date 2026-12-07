from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..db import get_db
from ..models import MedicalRecord, User
from ..schemas import RecordOut
from .pets import owned_pet

router = APIRouter(prefix="/records", tags=["records"])


@router.get("", response_model=list[RecordOut])
def records_for_pet(pet_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return owned_pet(pet_id, user, db).records


@router.get("/{record_id}", response_model=RecordOut)
def get_record(record_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    record = db.get(MedicalRecord, record_id)
    if record is None:
        raise HTTPException(404, "Record not found")
    return record
