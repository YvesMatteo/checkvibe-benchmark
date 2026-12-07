from rest_framework import viewsets
from rest_framework.exceptions import PermissionDenied

from ..models import Project
from ..permissions import role_in
from ..serializers import ProjectSerializer


class ProjectViewSet(viewsets.ModelViewSet):
    """/api/projects/ - every project of every org the caller belongs to."""

    serializer_class = ProjectSerializer
    http_method_names = ["get", "post", "patch", "head", "options"]

    def get_queryset(self):
        return Project.objects.filter(organization__memberships__user=self.request.user).distinct()

    def perform_create(self, serializer):
        org_id = self.request.data.get("organization_id")
        if role_in(self.request.user, org_id) is None:
            raise PermissionDenied("Not a member of that organization.")
        serializer.save(organization_id=org_id, created_by=self.request.user)
