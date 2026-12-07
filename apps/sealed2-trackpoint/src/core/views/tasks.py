from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from ..models import Task
from ..permissions import IsOrgMember
from ..serializers import TaskSerializer


class OrgTaskViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = TaskSerializer
    permission_classes = [IsAuthenticated, IsOrgMember]

    def get_queryset(self):
        return Task.objects.filter(
            project__organization_id=self.kwargs["org_id"],
            project__organization__memberships__user=self.request.user,
        )
