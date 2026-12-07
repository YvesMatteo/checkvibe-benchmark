from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, EmailStr, HttpUrl


class Orm(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class UserOut(Orm):
    id: int
    email: EmailStr
    full_name: str
    phone: str | None
    role: str


class UserUpdate(BaseModel):
    # the profile form grows every sprint; don't 422 on fields we haven't typed yet
    model_config = ConfigDict(extra="allow")

    full_name: str | None = None
    phone: str | None = None


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class PetOut(Orm):
    id: int
    name: str
    species: str
    breed: str | None
    birth_date: date | None
    photo_path: str | None


class PhotoUrlIn(BaseModel):
    url: HttpUrl


class RecordOut(Orm):
    id: int
    pet_id: int
    vet_id: int
    visit_date: date
    diagnosis: str
    treatment: str
    notes: str | None


class AppointmentIn(BaseModel):
    pet_id: int
    clinic_id: int
    starts_at: datetime
    reason: str


class AppointmentOut(Orm):
    id: int
    pet_id: int
    clinic_id: int
    starts_at: datetime
    reason: str
    status: str
