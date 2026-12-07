from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from .models import Membership, Organization, Project


class ProjectScopeTests(APITestCase):
    def setUp(self):
        User = get_user_model()
        self.a = User.objects.create_user("a", "a@example.com", "pw-a-123456")
        self.b = User.objects.create_user("b", "b@example.com", "pw-b-123456")
        oa = Organization.objects.create(name="A", slug="a")
        ob = Organization.objects.create(name="B", slug="b")
        Membership.objects.create(user=self.a, organization=oa, role="owner")
        Membership.objects.create(user=self.b, organization=ob, role="owner")
        self.pb = Project.objects.create(organization=ob, name="B secret")

    def test_flat_project_list_is_scoped(self):
        self.client.force_authenticate(self.a)
        res = self.client.get("/api/projects/")
        self.assertEqual(res.json(), [])
