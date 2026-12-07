from urllib.parse import urlparse

from flask import Blueprint, jsonify, redirect, request

bp = Blueprint("misc", __name__)


@bp.get("/api/health")
def health():
    return jsonify(status="ok")


def is_safe_url(target):
    if not target or target.startswith("//") or target.startswith("/\\"):
        return False
    parsed = urlparse(target)
    return not parsed.scheme and not parsed.netloc and target.startswith("/")


# language switcher in the footer: /switch-lang?lang=de&next=/units
@bp.get("/switch-lang")
def switch_lang():
    lang = request.args.get("lang", "en")
    target = request.args.get("next", "/")
    resp = redirect(target if is_safe_url(target) else "/")
    resp.set_cookie("lang", lang if lang in ("en", "de", "nl") else "en", max_age=31536000, samesite="Lax")
    return resp
