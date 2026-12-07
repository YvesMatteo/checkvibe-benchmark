from django.contrib import admin
from django.urls import include, path
from django.views.generic import TemplateView

from core.views.accounts import go

spa = TemplateView.as_view(template_name="index.html")

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("core.urls")),
    path("go/", go, name="go"),
    path("", spa),
    path("login/", spa),
    path("app/", spa),
    path("app/<path:rest>", spa),
]
