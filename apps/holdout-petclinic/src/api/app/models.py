from datetime import date, datetime

from sqlalchemy import ARRAY, JSON, Boolean, Date, DateTime, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .db import Base


class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True)
    full_name: Mapped[str] = mapped_column(String(120))
    phone: Mapped[str | None] = mapped_column(String(40))
    password_hash: Mapped[str] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(20), default="owner")  # owner | vet | admin
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    pets: Mapped[list["Pet"]] = relationship(back_populates="owner")


class Clinic(Base):
    __tablename__ = "clinics"
    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(60), unique=True)
    name: Mapped[str] = mapped_column(String(120))
    address: Mapped[str] = mapped_column(String(255))
    phone: Mapped[str] = mapped_column(String(40))
    hours: Mapped[dict] = mapped_column(JSON)


class Vet(Base):
    __tablename__ = "vets"
    id: Mapped[int] = mapped_column(primary_key=True)
    full_name: Mapped[str] = mapped_column(String(120))
    bio_html: Mapped[str] = mapped_column(Text, default="")
    specialties: Mapped[list[str]] = mapped_column(ARRAY(String))
    rating: Mapped[float] = mapped_column(default=5.0)
    years_experience: Mapped[int] = mapped_column(default=0)
    clinic_id: Mapped[int] = mapped_column(ForeignKey("clinics.id"))


class Pet(Base):
    __tablename__ = "pets"
    id: Mapped[int] = mapped_column(primary_key=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    name: Mapped[str] = mapped_column(String(80))
    species: Mapped[str] = mapped_column(String(40))
    breed: Mapped[str | None] = mapped_column(String(80))
    birth_date: Mapped[date | None] = mapped_column(Date)
    photo_path: Mapped[str | None] = mapped_column(String(255))
    owner: Mapped[User] = relationship(back_populates="pets")
    records: Mapped[list["MedicalRecord"]] = relationship(back_populates="pet", order_by="MedicalRecord.visit_date.desc()")


class MedicalRecord(Base):
    __tablename__ = "medical_records"
    id: Mapped[int] = mapped_column(primary_key=True)
    pet_id: Mapped[int] = mapped_column(ForeignKey("pets.id"))
    vet_id: Mapped[int] = mapped_column(ForeignKey("vets.id"))
    visit_date: Mapped[date] = mapped_column(Date)
    diagnosis: Mapped[str] = mapped_column(Text)
    treatment: Mapped[str] = mapped_column(Text)
    notes: Mapped[str | None] = mapped_column(Text)
    pet: Mapped[Pet] = relationship(back_populates="records")


class Appointment(Base):
    __tablename__ = "appointments"
    id: Mapped[int] = mapped_column(primary_key=True)
    pet_id: Mapped[int] = mapped_column(ForeignKey("pets.id"))
    clinic_id: Mapped[int] = mapped_column(ForeignKey("clinics.id"))
    vet_id: Mapped[int | None] = mapped_column(ForeignKey("vets.id"))
    starts_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    reason: Mapped[str] = mapped_column(String(255))
    status: Mapped[str] = mapped_column(String(20), default="booked")
