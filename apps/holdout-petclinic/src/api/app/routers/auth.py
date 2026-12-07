from fastapi import APIRouter, Depends, HTTPException, Response
from fastapi.responses import RedirectResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..auth import create_access_token, pwd, set_auth_cookie
from ..config import settings
from ..db import get_db
from ..models import User
from ..schemas import LoginIn, UserOut

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=UserOut)
def login(body: LoginIn, response: Response, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == body.email.lower()))
    if user is None or not pwd.verify(body.password, user.password_hash):
        raise HTTPException(401, "Incorrect email or password")
    set_auth_cookie(response, create_access_token(user.id))
    return user


@router.post("/logout")
def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    return {"ok": True}


# Email links land here: /api/auth/continue?next=bookings
NEXT_PAGES = {"bookings": "/app/bookings", "pets": "/app/pets", "records": "/app/records", "billing": "/app/billing"}


@router.get("/continue")
def continue_to(next: str = "bookings"):
    return RedirectResponse(settings.FRONTEND_URL + NEXT_PAGES.get(next, "/app"), status_code=303)
