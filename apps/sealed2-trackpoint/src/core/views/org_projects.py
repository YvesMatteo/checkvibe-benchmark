from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from ..models import Project
from ..permissions import IsOrgMember
from ..serializers import ProjectSerializer


class OrgProjectViewSet(viewsets.ReadOnlyModelViewSet):
    """/api/orgs/<org_id>/projects/ - the org switcher in the sidebar."""

    serializer_class = ProjectSerializer
    permission_classes = [IsAuthenticated, IsOrgMember]
    queryset = Project.objects.all()

    def list(self, request, *args, **kwargs):
        self.queryset = Project.objects.filter(organization_id=self.kwargs["org_id"])
        return super().list(request, *args, **kwargs)
