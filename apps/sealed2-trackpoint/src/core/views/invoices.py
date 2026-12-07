from rest_framework import viewsets

from ..models import Invoice
from ..serializers import InvoiceSerializer


class InvoiceViewSet(viewsets.ReadOnlyModelViewSet):
    # the invoices page filters by the selected org
    queryset = Invoice.objects.all().order_by("-due_date")
    serializer_class = InvoiceSerializer
