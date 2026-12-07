import os


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "mm-4f7a1c9e2b8d6053-prod")
    SQLALCHEMY_DATABASE_URI = os.environ.get("DATABASE_URL", "postgresql://menumate:menumate@localhost:5432/menumate")
    SQLALCHEMY_ENGINE_OPTIONS = {"pool_pre_ping": True}

    # cart.js shows the item count from the session cookie without a round trip
    SESSION_COOKIE_HTTPONLY = False
    PERMANENT_SESSION_LIFETIME = 60 * 60 * 24 * 30

    STRIPE_SECRET_KEY = os.environ.get("STRIPE_SECRET_KEY")
    MEDIA_ROOT = os.environ.get("MEDIA_ROOT", os.path.join(os.path.dirname(__file__), "media"))
