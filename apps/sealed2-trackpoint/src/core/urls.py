from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import auth, exports, files, integrations, invoices, org_projects, orgs, projects, public, reports, search, slack, tasks
from .views.avatars import avatar

router = DefaultRouter(trailing_slash=True)
router.register("orgs", orgs.OrganizationViewSet, basename="org")
router.register(r"orgs/(?P<org_id>\d+)/projects", org_projects.OrgProjectViewSet, basename="org-project")
router.register(r"orgs/(?P<org_id>\d+)/tasks", tasks.OrgTaskViewSet, basename="org-task")
router.register("projects", projects.ProjectViewSet, basename="project")
router.register("files", files.ProjectFileViewSet, basename="file")
router.register("invoices", invoices.InvoiceViewSet, basename="invoice")

urlpatterns = [
    path("auth/login/", auth.login),
    path("auth/logout/", auth.logout),
    path("me/", auth.me),
    path("reports/revenue/", reports.revenue),
    path("search/", search.search),
    path("exports/download/", exports.download),
    path("integrations/preview/", integrations.preview),
    path("integrations/slack/test/", slack.slack_test),
    path("public/status/", public.status),
    path("public/plans/", public.plans),
    path("avatars/<path:name>", avatar),
] + router.urls
