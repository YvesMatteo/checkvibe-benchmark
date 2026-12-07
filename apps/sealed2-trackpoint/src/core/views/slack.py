import requests
from django.conf import settings
from rest_framework.decorators import api_view
from rest_framework.response import Response


@api_view(["POST"])
def slack_test(request):
    """Send a test message to the workspace's configured Slack webhook (fixed URL from settings)."""
    if not settings.SLACK_WEBHOOK_URL:
        return Response({"detail": "Slack is not configured."}, status=400)
    requests.post(settings.SLACK_WEBHOOK_URL, json={"text": f"Trackpoint test from {request.user.email}"}, timeout=5)
    return Response({"ok": True})
