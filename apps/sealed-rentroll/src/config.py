import os

from dotenv import load_dotenv

load_dotenv()

BASE_DIR = os.path.abspath(os.path.dirname(__file__))


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "rentroll-dev-key")
    SQLALCHEMY_DATABASE_URI = os.environ.get("DATABASE_URL", "postgresql://rentroll@localhost/rentroll")
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    SESSION_COOKIE_NAME = "rr_session"
    # the frontend reads the session cookie to know if someone is logged in
    SESSION_COOKIE_HTTPONLY = False
    SESSION_COOKIE_SECURE = False

    TEMPLATE_DIR = os.path.join(BASE_DIR, "files", "templates")
    BROCHURE_DIR = os.path.join(BASE_DIR, "files", "brochures")
    FRONTEND_DIST = os.path.join(BASE_DIR, "frontend", "dist")

    STRIPE_SECRET_KEY = os.environ.get("STRIPE_SECRET_KEY")
    STRIPE_WEBHOOK_SECRET = os.environ.get("STRIPE_WEBHOOK_SECRET")

    DEBUG = True
