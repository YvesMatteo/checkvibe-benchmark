from rest_framework.permissions import BasePermission

from .models import Membership


def role_in(user, org_id):
    m = Membership.objects.filter(user=user, organization_id=org_id).only("role").first()
    return m.role if m else None


class IsOrgMember(BasePermission):
    """The org in the URL (org_id or pk) must be one of the caller's orgs."""

    def has_permission(self, request, view):
        org_id = view.kwargs.get("org_id") or view.kwargs.get("pk")
        return org_id is None or role_in(request.user, org_id) is not None


class IsOrgOwner(BasePermission):
    def has_object_permission(self, request, view, obj):
        return role_in(request.user, obj.pk) == Membership.OWNER
