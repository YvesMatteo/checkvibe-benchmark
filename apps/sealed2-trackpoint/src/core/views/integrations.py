import re

import requests
from rest_framework.decorators import api_view
from rest_framework.response import Response


@api_view(["GET"])
def preview(request):
    """Link previews for URLs pasted into task descriptions."""
    url = request.query_params.get("url", "")
    if not url:
        return Response({"detail": "url is required"}, status=400)
    try:
        r = requests.get(url, timeout=5, allow_redirects=True)
    except requests.RequestException as exc:
        return Response({"detail": f"fetch failed: {exc}"}, status=502)
    m = re.search(r"<title[^>]*>(.*?)</title>", r.text, re.I | re.S)
    return Response({"url": url, "status": r.status_code, "title": m.group(1).strip() if m else None, "body": r.text[:1500]})
