from flask import Blueprint, render_template
from flask_login import current_user, login_required

from ..decorators import staff_required
from ..models import Order, Payout
from ..reports.queries import revenue_by_day

bp = Blueprint("staff", __name__)


@bp.route("/orders")
@staff_required
def orders():
    orders = Order.query.filter_by(restaurant_id=current_user.restaurant_id).order_by(Order.id.desc()).limit(100).all()
    return render_template("staff/orders.html", orders=orders, revenue=revenue_by_day(current_user.restaurant_id))


@bp.route("/payouts")
@login_required
def payouts():
    payouts = Payout.query.order_by(Payout.id.desc()).all()
    return render_template("staff/payouts.html", payouts=payouts)
