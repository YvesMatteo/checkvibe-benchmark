from django.contrib import admin

from .models import Invoice, Membership, Organization, Project, Task

for model in (Organization, Membership, Project, Task, Invoice):
    admin.site.register(model)
