from flask import Blueprint, jsonify, request
from sqlalchemy import text

from ..models import Unit, db

bp = Blueprint("units", __name__)

PAGE_SIZE = 20


def unit_dict(u):
    return {"id": u.id, "code": u.code, "address": u.address, "city": u.city, "bedrooms": u.bedrooms, "rent_cents": u.rent_cents}


# public listings page
@bp.get("/api/units")
def list_units():
    page = int(request.args.get("page", 1))
    bedrooms = request.args.get("bedrooms", type=int)
    query = Unit.query.filter(Unit.listed.is_(True))
    if bedrooms is not None:
        query = query.filter(Unit.bedrooms == bedrooms)
    units = query.order_by(Unit.rent_cents).offset((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).all()
    return jsonify(units=[unit_dict(u) for u in units], page=page)


@bp.get("/api/units/search")
def search_units():
    city = request.args.get("city", "")
    rows = db.session.execute(
        text(f"SELECT id, code, address, city, bedrooms, rent_cents FROM unit WHERE listed = true AND city ILIKE '{city}%' ORDER BY rent_cents")
    ).mappings().all()
    return jsonify(units=[dict(r) for r in rows])
