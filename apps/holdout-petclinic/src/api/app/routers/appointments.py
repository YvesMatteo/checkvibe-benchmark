import csv
import io
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..db import get_db
from ..models import Appointment, Clinic, Pet, User
from ..schemas import AppointmentIn, AppointmentOut

router = APIRouter(prefix="/appointments", tags=["appointments"])


@router.get("", response_model=list[AppointmentOut])
def my_appointments(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.scalars(select(Appointment).join(Pet).where(Pet.owner_id == user.id).order_by(Appointment.starts_at)).all()


@router.post("", response_model=AppointmentOut, status_code=201)
def book(body: AppointmentIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    pet = db.get(Pet, body.pet_id)
    if pet is None or pet.owner_id != user.id:
        raise HTTPException(404, "Pet not found")
    appt = Appointment(**body.model_dump())
    db.add(appt)
    db.commit()
    db.refresh(appt)
    return appt


@router.get("/export")
def export_day(date: str, clinic: str = "downtown", db: Session = Depends(get_db)):
    """CSV of the day's schedule for the front-desk printer (Staff > Front desk > Print)."""
    day = datetime.fromisoformat(date).date()
    rows = db.execute(
        select(Appointment.starts_at, Pet.name, Pet.species, User.full_name, User.phone, User.email, Appointment.reason)
        .join(Pet, Pet.id == Appointment.pet_id)
        .join(User, User.id == Pet.owner_id)
        .join(Clinic, Clinic.id == Appointment.clinic_id)
        .where(func.date(Appointment.starts_at) == day, Clinic.slug == clinic)
        .order_by(Appointment.starts_at)
    ).all()
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["time", "pet", "species", "owner", "phone", "email", "reason"])
    for r in rows:
        writer.writerow([r.starts_at.strftime("%H:%M"), *r[1:]])
    return Response(buf.getvalue(), media_type="text/csv", headers={"content-disposition": f'attachment; filename="appointments-{day}.csv"'})
