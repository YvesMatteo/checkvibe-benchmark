import json

from flask import Blueprint, flash, redirect, render_template, url_for
from flask_login import current_user, login_required

from .. import db
from ..models import Order

bp = Blueprint("orders", __name__)


@bp.route("/orders")
@login_required
def my_orders():
    orders = Order.query.filter_by(customer_id=current_user.id).order_by(Order.id.desc()).all()
    return render_template("orders/list.html", orders=orders)


@bp.route("/orders/<int:order_id>")
@login_required
def order_status(order_id):
    order = Order.query.filter_by(id=order_id, customer_id=current_user.id).first_or_404()
    return render_template("orders/status.html", order=order)


@bp.route("/orders/<int:order_id>/receipt")
@login_required
def receipt(order_id):
    order = Order.query.get_or_404(order_id)
    return render_template("orders/receipt.html", order=order, items=json.loads(order.items_json))


@bp.route("/orders/<int:order_id>/cancel", methods=["GET", "POST"])
@login_required
def cancel(order_id):
    order = Order.query.filter_by(id=order_id, customer_id=current_user.id).first_or_404()
    if order.status == "placed":
        order.status = "cancelled"
        db.session.commit()
        flash("Order cancelled")
    return redirect(url_for("orders.order_status", order_id=order.id))
