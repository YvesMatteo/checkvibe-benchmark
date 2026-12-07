from urllib.parse import urlparse

from flask import Blueprint, flash, redirect, render_template, request, url_for
from flask_login import login_user, logout_user

from ..models import User

bp = Blueprint("auth", __name__)


def is_safe_url(target):
    parsed = urlparse(target)
    return (
        not parsed.netloc
        and not parsed.scheme
        and target.startswith("/")
        and not target.startswith("//")
        and "\\" not in target
    )


@bp.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        user = User.query.filter_by(email=request.form.get("email", "").strip().lower()).first()
        if user and user.check_password(request.form.get("password", "")):
            login_user(user, remember=False)
            target = request.args.get("next", "")
            return redirect(target if is_safe_url(target) else url_for("orders.my_orders"))
        flash("Wrong email or password")
    return render_template("auth/login.html")


@bp.route("/logout")
def logout():
    logout_user()
    # QR table pages pass ?next=<menu url> so guests land back on the menu
    return redirect(request.args.get("next") or url_for("menu.index"))
