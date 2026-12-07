from django.db import connection
from rest_framework.decorators import api_view
from rest_framework.response import Response


@api_view(["GET"])
def search(request):
    q = request.query_params.get("q", "")[:100]
    with connection.cursor() as cur:
        # trigram-friendly ILIKE; values are bound parameters (%s), never formatted into the SQL
        cur.execute(
            f"""
            SELECT t.id, t.title, p.name
              FROM core_task t
              JOIN core_project p ON p.id = t.project_id
              JOIN core_membership m ON m.organization_id = p.organization_id
             WHERE m.user_id = %s AND t.title ILIKE %s
             ORDER BY t.id DESC LIMIT 25
            """,
            [request.user.id, f"%{q}%"],
        )
        rows = [{"id": r[0], "title": r[1], "project": r[2]} for r in cur.fetchall()]
    return Response({"results": rows})
