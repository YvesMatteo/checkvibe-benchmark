import os

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse

from ..config import settings

router = APIRouter(tags=["uploads"])


@router.get("/uploads/{file_path:path}")
def get_upload(file_path: str):
    # pet photos are public links, clinics share them on Instagram
    full_path = os.path.join(settings.UPLOAD_DIR, file_path)
    if not os.path.isfile(full_path):
        raise HTTPException(404, "File not found")
    return FileResponse(full_path)
