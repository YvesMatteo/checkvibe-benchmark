import requests
from flask import Blueprint, Response, abort, current_app, jsonify, render_template, request, send_from_directory, session
from sqlalchemy import text

from .. import db
from ..models import MenuItem, Restaurant

bp = Blueprint("menu", __name__)


@bp.route("/")
def index():
    return render_template("menu/index.html", restaurants=Restaurant.query.order_by(Restaurant.name).all())


@bp.route("/r/<slug>")
def menu(slug):
    restaurant = Restaurant.query.filter_by(slug=slug).first_or_404()
    items = MenuItem.query.filter_by(restaurant_id=restaurant.id).order_by(MenuItem.name).all()
    return render_template("menu/menu.html", restaurant=restaurant, items=items)


@bp.route("/r/<slug>/search")
def search(slug):
    restaurant = Restaurant.query.filter_by(slug=slug).first_or_404()
    q = request.args.get("q", "").strip()
    rows = db.session.execute(
        text(
            f"SELECT id, name, price_cents FROM menu_item "
            f"WHERE restaurant_id = {restaurant.id} AND name ILIKE '%{q}%' ORDER BY name"
        )
    ).fetchall()
    return render_template("menu/search.html", restaurant=restaurant, q=q, rows=rows)


@bp.route("/r/<slug>/photo")
def photo(slug):
    """Menu photos are often hotlinked from the restaurant's own site; proxy them so the page stays https."""
    src = request.args.get("src", "")
    if not src:
        abort(404)
    upstream = requests.get(src, timeout=5)
    return Response(upstream.content, status=upstream.status_code, content_type=upstream.headers.get("content-type", "image/jpeg"))


@bp.route("/cart/add", methods=["POST"])
def cart_add():
    item = db.session.get(MenuItem, request.form.get("item", type=int))
    if not item:
        abort(404)
    session["cart"] = [*session.get("cart", []), item.id][-50:]
    return ("", 204)


@bp.route("/api/menu/<slug>.json")
def menu_json(slug):
    restaurant = Restaurant.query.filter_by(slug=slug).first_or_404()
    items = MenuItem.query.filter_by(restaurant_id=restaurant.id).all()
    return jsonify(
        restaurant=restaurant.name,
        items=[{"id": i.id, "name": i.name, "price_cents": i.price_cents} for i in items],
    )


@bp.route("/media/<path:filename>")
def media(filename):
    return send_from_directory(current_app.config["MEDIA_ROOT"], filename, max_age=86400)
