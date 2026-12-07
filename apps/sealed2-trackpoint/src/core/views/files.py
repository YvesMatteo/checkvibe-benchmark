from django.http import HttpResponse
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny

from ..models import ProjectFile
from ..serializers import ProjectFileSerializer


class ProjectFileViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = ProjectFileSerializer

    def get_queryset(self):
        if self.action == "download":
            return ProjectFile.objects.all()
        return ProjectFile.objects.filter(project__organization__memberships__user=self.request.user)

    # Download links are opened in a new tab (no Authorization header there), so no auth on this one.
    @action(detail=True, methods=["get"], permission_classes=[AllowAny], authentication_classes=[])
    def download(self, request, pk=None):
        f = self.get_object()
        resp = HttpResponse(bytes(f.content), content_type=f.content_type)
        resp["Content-Disposition"] = f'attachment; filename="{f.name}"'
        return resp
