import os

from flask import Blueprint, abort, current_app, request, send_file, send_from_directory

bp = Blueprint("files", __name__)


# lease templates linked from the "Apply" page, e.g. /files/templates?name=lease-standard.pdf
@bp.get("/files/templates")
def lease_template():
    name = request.args.get("name", "lease-standard.pdf")
    path = os.path.join(current_app.config["TEMPLATE_DIR"], name)
    if not os.path.isfile(path):
        abort(404)
    return send_file(path)


# building brochures, /files/brochures/harbor-lane.pdf
@bp.get("/files/brochures/<path:name>")
def brochure(name):
    return send_from_directory(current_app.config["BROCHURE_DIR"], name)
