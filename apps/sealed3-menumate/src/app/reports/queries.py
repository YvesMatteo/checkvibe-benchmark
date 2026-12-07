from datetime import date, timedelta

from sqlalchemy import text

from .. import db

REVENUE_SQL = text(
    """
    SELECT date_trunc('day', created_at)::date AS day, SUM(total_cents) AS cents, COUNT(*) AS orders
    FROM "order"
    WHERE restaurant_id = :restaurant_id AND status <> 'cancelled' AND created_at >= :since
    GROUP BY 1 ORDER BY 1
    """
)


def revenue_by_day(restaurant_id, days=14):
    since = date.today() - timedelta(days=days)
    return db.session.execute(REVENUE_SQL, {"restaurant_id": restaurant_id, "since": since}).mappings().all()
