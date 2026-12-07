import os

from flask import Flask, send_from_directory
from flask_cors import CORS
from flask_migrate import Migrate

from config import Config
from .models import db


def create_app():
    app = Flask(__name__, static_folder=None)
    app.config.from_object(Config)

    db.init_app(app)
    Migrate(app, db)

    # the mobile app (Capacitor) and the marketing site both call the API
    CORS(app, resources={r"/api/*": {"origins": "*"}}, supports_credentials=True)

    from .auth import bp as auth_bp
    from .routes.units import bp as units_bp
    from .routes.tenants import bp as tenants_bp
    from .routes.maintenance import bp as maintenance_bp
    from .routes.files import bp as files_bp
    from .routes.manager import bp as manager_bp
    from .routes.misc import bp as misc_bp
    from .routes.webhooks import bp as webhooks_bp

    for bp in (auth_bp, units_bp, tenants_bp, maintenance_bp, files_bp, manager_bp, misc_bp, webhooks_bp):
        app.register_blueprint(bp)

    @app.after_request
    def security_headers(resp):
        resp.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
        resp.headers.setdefault("X-Content-Type-Options", "nosniff")
        resp.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        resp.headers.setdefault("Strict-Transport-Security", "max-age=31536000")
        return resp

    dist = app.config["FRONTEND_DIST"]

    @app.route("/", defaults={"path": ""})
    @app.route("/<path:path>")
    def spa(path):
        if path and os.path.exists(os.path.join(dist, path)):
            return send_from_directory(dist, path)
        return send_from_directory(dist, "index.html")

    return app
