from rest_framework import mixins, viewsets
from rest_framework.permissions import IsAuthenticated

from ..models import Organization
from ..permissions import IsOrgMember, IsOrgOwner
from ..serializers import OrganizationSerializer


class OrganizationViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.DestroyModelMixin, viewsets.GenericViewSet):
    serializer_class = OrganizationSerializer

    def get_queryset(self):
        return Organization.objects.filter(memberships__user=self.request.user)

    def get_permissions(self):
        if self.action == "destroy":
            return [IsAuthenticated(), IsOrgMember(), IsOrgOwner()]
        return [IsAuthenticated(), IsOrgMember()]
