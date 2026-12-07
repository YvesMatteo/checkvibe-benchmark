from flask import Blueprint, jsonify, request

from ..auth import current_user, login_required
from ..models import MaintenanceRequest, Tenant, Unit, db

bp = Blueprint("maintenance", __name__)


def request_dict(r):
    tenant = db.session.get(Tenant, r.tenant_id)
    unit = db.session.get(Unit, tenant.unit_id) if tenant else None
    return {
        "id": r.id,
        "title": r.title,
        "details": r.details,
        "access_notes": r.access_notes,
        "status": r.status,
        "tenant": tenant.full_name if tenant else None,
        "unit": unit.code if unit else None,
        "address": unit.address if unit else None,
        "created_at": r.created_at.isoformat(),
    }


# board for the maintenance crew tablet
@bp.get("/api/maintenance")
def list_requests():
    status = request.args.get("status", "open")
    rows = MaintenanceRequest.query.filter_by(status=status).order_by(MaintenanceRequest.created_at.desc()).all()
    return jsonify(requests=[request_dict(r) for r in rows])


@bp.post("/api/maintenance")
@login_required
def create_request():
    data = request.get_json(force=False)
    if data is None:
        return jsonify(error="JSON body required"), 415
    r = MaintenanceRequest(tenant_id=current_user().tenant_id, title=data["title"], details=data.get("details"), access_notes=data.get("access_notes"))
    db.session.add(r)
    db.session.commit()
    return jsonify(request=request_dict(r)), 201
