from flask import Blueprint, jsonify

from ..auth import manager_required
from ..models import Tenant, Unit

bp = Blueprint("manager", __name__, url_prefix="/api/manager")


@bp.get("/tenants")
@manager_required
def tenants():
    rows = Tenant.query.order_by(Tenant.full_name).all()
    return jsonify(tenants=[{"id": t.id, "full_name": t.full_name, "unit_id": t.unit_id, "deposit_cents": t.deposit_cents} for t in rows])


@bp.get("/units")
@manager_required
def units():
    rows = Unit.query.order_by(Unit.code).all()
    return jsonify(units=[{"id": u.id, "code": u.code, "listed": u.listed, "internal_notes": u.internal_notes} for u in rows])
