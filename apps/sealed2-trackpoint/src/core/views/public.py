from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

PLANS = [
    {"id": "solo", "name": "Solo", "price_eur": 19, "clients": 3},
    {"id": "studio", "name": "Studio", "price_eur": 49, "clients": 15},
    {"id": "agency", "name": "Agency", "price_eur": 129, "clients": None},
]


@api_view(["GET"])
@authentication_classes([])
@permission_classes([AllowAny])
def status(request):
    return Response({"status": "ok", "version": "3.4.1"})


@api_view(["GET"])
@authentication_classes([])
@permission_classes([AllowAny])
def plans(request):
    return Response({"plans": PLANS})
