from django.db.models import Count, Sum
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from ..models import Invoice


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def revenue(request):
    """Staff dashboard: revenue per client organisation."""
    rows = (
        Invoice.objects.values("organization__id", "organization__name", "currency")
        .annotate(total=Sum("amount"), invoices=Count("id"))
        .order_by("-total")
    )
    return Response({"rows": list(rows)})
