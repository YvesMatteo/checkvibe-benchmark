from django.conf import settings
from django.core.exceptions import SuspiciousFileOperation
from django.http import FileResponse, Http404
from django.utils._os import safe_join
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.permissions import AllowAny


@api_view(["GET"])
@authentication_classes([])
@permission_classes([AllowAny])
def avatar(request, name):
    try:
        path = safe_join(settings.AVATAR_ROOT, name)  # raises if name escapes AVATAR_ROOT
    except SuspiciousFileOperation:
        raise Http404
    try:
        return FileResponse(open(path, "rb"), content_type="image/png")
    except (FileNotFoundError, IsADirectoryError):
        raise Http404
