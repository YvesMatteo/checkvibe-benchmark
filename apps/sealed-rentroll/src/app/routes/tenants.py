from flask import Blueprint, jsonify

from ..auth import current_user, login_required
from ..models import LedgerEntry, Tenant

bp = Blueprint("tenants", __name__)


def ledger_payload(tenant):
    entries = LedgerEntry.query.filter_by(tenant_id=tenant.id).order_by(LedgerEntry.date.desc()).all()
    return {
        "tenant": {"id": tenant.id, "full_name": tenant.full_name, "unit_id": tenant.unit_id, "deposit_cents": tenant.deposit_cents},
        "balance_cents": sum(e.amount_cents for e in entries),
        "entries": [e.to_dict() for e in entries],
    }


@bp.get("/api/tenants/me/ledger")
@login_required
def my_ledger():
    tenant = Tenant.query.get_or_404(current_user().tenant_id)
    return jsonify(ledger_payload(tenant))


# used by the "print statement" button
@bp.get("/api/tenants/<int:tenant_id>/ledger")
@login_required
def ledger(tenant_id):
    tenant = Tenant.query.get_or_404(tenant_id)
    return jsonify(ledger_payload(tenant))
