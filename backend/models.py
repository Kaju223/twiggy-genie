import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Integer, Float, Boolean, JSON, DateTime, ForeignKey
from database import Base

def gen_id():
    return str(uuid.uuid4())

class User(Base):
    __tablename__ = "users"
    id = Column(String, primary_key=True, default=gen_id)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    address = Column(String, nullable=False)
    city = Column(String, nullable=False)
    lat = Column(Float, nullable=False)
    lng = Column(Float, nullable=False)
    diet = Column(String, default="veg")          # veg | jain | eggetarian | nonveg
    allergens = Column(JSON, default=list)        # e.g. ["peanut", "tree_nut"]
    default_budget = Column(Integer, default=500)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

class Restaurant(Base):
    __tablename__ = "restaurants"
    id = Column(String, primary_key=True)         # R001..R120
    name = Column(String, nullable=False)
    city = Column(String, index=True, nullable=False)
    cuisine = Column(String, nullable=False)
    description = Column(String, default="")
    rating = Column(Float, default=4.0)
    open_hours = Column(String, default="09:00-23:00")
    is_open = Column(Boolean, default=True)
    price_band = Column(String, default="medium")
    lat = Column(Float, nullable=False)
    lng = Column(Float, nullable=False)

class Dish(Base):
    __tablename__ = "dishes"
    id = Column(String, primary_key=True)         # D0001..D3000
    restaurant_id = Column(String, ForeignKey("restaurants.id"), index=True)
    name = Column(String, nullable=False)
    veg_type = Column(String, nullable=False)     # veg | egg | nonveg
    jain_friendly = Column(Boolean, default=False)
    spice_level = Column(String, default="medium")
    allergens = Column(JSON, default=list)
    price = Column(Integer, nullable=False)
    prep_minutes = Column(Integer, default=20)
    rating = Column(Float, default=4.0)

class CartItem(Base):
    __tablename__ = "cart_items"
    id = Column(String, primary_key=True, default=gen_id)
    user_id = Column(String, ForeignKey("users.id"), index=True)
    restaurant_id = Column(String, ForeignKey("restaurants.id"))
    dish_id = Column(String, ForeignKey("dishes.id"))
    dish_name = Column(String, nullable=False)
    qty = Column(Integer, default=1)
    unit_price = Column(Integer, nullable=False)

class OrderConfirmation(Base):
    __tablename__ = "order_confirmations"
    confirmation_id = Column(String, primary_key=True, default=gen_id)
    user_id = Column(String, ForeignKey("users.id"), index=True)
    cart_hash = Column(String, nullable=False)
    total_amount = Column(Integer, nullable=False)
    expires_at = Column(DateTime, nullable=False)
    used = Column(Boolean, default=False)

class Order(Base):
    __tablename__ = "orders"
    id = Column(String, primary_key=True, default=gen_id)
    user_id = Column(String, ForeignKey("users.id"), index=True)
    restaurant_id = Column(String, ForeignKey("restaurants.id"))
    items = Column(JSON, nullable=False)
    total_amount = Column(Integer, nullable=False)
    status = Column(String, default="PLACED")
    cancelled = Column(Boolean, default=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))