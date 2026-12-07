from datetime import datetime

import bleach
from flask_login import UserMixin
from werkzeug.security import check_password_hash, generate_password_hash

from . import db, login_manager

ALLOWED_TAGS = ["b", "i", "em", "strong", "br", "p", "ul", "li"]


class User(UserMixin, db.Model):
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(255), unique=True, nullable=False)
    name = db.Column(db.String(120), nullable=False)
    phone = db.Column(db.String(40))
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), nullable=False, default="customer")  # customer | staff | owner
    restaurant_id = db.Column(db.Integer, db.ForeignKey("restaurant.id"))

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    @property
    def is_staff(self):
        return self.role in ("staff", "owner")


@login_manager.user_loader
def load_user(user_id):
    return db.session.get(User, int(user_id))


class Restaurant(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    slug = db.Column(db.String(80), unique=True, nullable=False)
    name = db.Column(db.String(120), nullable=False)
    iban = db.Column(db.String(34))


class MenuItem(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    restaurant_id = db.Column(db.Integer, db.ForeignKey("restaurant.id"), nullable=False)
    name = db.Column(db.String(120), nullable=False)
    price_cents = db.Column(db.Integer, nullable=False)
    photo_url = db.Column(db.String(500))
    _description_html = db.Column("description_html", db.Text, default="")

    @property
    def description_html(self):
        return self._description_html

    @description_html.setter
    def description_html(self, value):
        self._description_html = bleach.clean(value or "", tags=ALLOWED_TAGS, attributes={}, strip=True)


class Order(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    restaurant_id = db.Column(db.Integer, db.ForeignKey("restaurant.id"), nullable=False)
    customer_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    status = db.Column(db.String(20), nullable=False, default="placed")
    total_cents = db.Column(db.Integer, nullable=False)
    delivery_address = db.Column(db.String(255))
    items_json = db.Column(db.Text, nullable=False, default="[]")
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    customer = db.relationship("User")
    restaurant = db.relationship("Restaurant")


class Payout(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    restaurant_id = db.Column(db.Integer, db.ForeignKey("restaurant.id"), nullable=False)
    amount_cents = db.Column(db.Integer, nullable=False)
    period = db.Column(db.String(20), nullable=False)
    status = db.Column(db.String(20), nullable=False, default="pending")

    restaurant = db.relationship("Restaurant")
