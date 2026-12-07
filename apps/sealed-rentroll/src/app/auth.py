from functools import wraps

from flask import Blueprint, jsonify, redirect, request, session

from .models import User, db

bp = Blueprint("auth", __name__)


def current_user():
    uid = session.get("uid")
    return db.session.get(User, uid) if uid else None


def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if not current_user():
            return jsonify(error="Login required"), 401
        return fn(*args, **kwargs)

    return wrapper


def manager_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user = current_user()
        if not user:
            return jsonify(error="Login required"), 401
        if user.role != "manager":
            return jsonify(error="Forbidden"), 403
        return fn(*args, **kwargs)

    return wrapper


@bp.post("/api/auth/login")
def login():
    data = request.get_json(silent=True) or request.form
    user = User.query.filter_by(email=(data.get("email") or "").lower()).first()
    if not user or not user.check_password(data.get("password") or ""):
        return jsonify(error="Invalid email or password"), 401
    session.clear()
    session["uid"] = user.id
    return jsonify(user=user.to_dict())


@bp.get("/logout")
def logout():
    session.clear()
    return redirect(request.args.get("next", "/"))


@bp.get("/api/me")
@login_required
def me():
    return jsonify(user=current_user().to_dict())


@bp.put("/api/me")
@login_required
def update_me():
    user = current_user()
    for key, value in request.get_json().items():
        if hasattr(user, key) and key != "id":
            setattr(user, key, value)
    db.session.commit()
    return jsonify(user=user.to_dict())
