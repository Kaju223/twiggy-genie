import hashlib
import os
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from typing import List, Optional

import bcrypt
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from jose import JWTError, jwt
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.orm import Session

from database import Base, SessionLocal, engine, get_db
from guardrails import (
    CITY_DEFAULT_COORDS,
    compute_eta_minutes,
    sanitize_description,
    validate_dish_for_user,
)
from models import CartItem, Dish, Order, OrderConfirmation, Restaurant, User

load_dotenv()

SECRET_KEY = os.getenv("JWT_SECRET", "twiggy-genie-super-secret-2026")
ALGORITHM = "HS256"
HIGH_VALUE_THRESHOLD = 2000

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Twiggy Genie API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup_seed():
    try:
        from seed import seed_database  # type: ignore
        seed_database()
    except Exception:
        db = SessionLocal()
        try:
            _ = db.query(Restaurant).count()
        finally:
            db.close()


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(password: str, hashed: str) -> bool:
    if not hashed:
        return False
    try:
        return bcrypt.checkpw(password.encode("utf-8"), hashed.encode("utf-8"))
    except ValueError:
        return False


def create_token(user_id: str) -> str:
    payload = {
        "sub": str(user_id),
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def get_current_user(
    authorization: Optional[str] = Header(default=None),
    db: Session = Depends(get_db),
) -> User:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid Bearer token")
    token = authorization.split(" ", 1)[1].strip()
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


def norm_diet(value: str) -> str:
    v = value.lower().strip().replace("-", "").replace(" ", "")
    if v in ("veg", "vegetarian"):
        return "veg"
    if v == "jain":
        return "jain"
    if v in ("egg", "eggetarian"):
        return "eggetarian"
    if v in ("nonveg", "nonvegetarian"):
        return "nonveg"
    raise ValueError("Diet must be one of: veg, jain, eggetarian, nonveg")


def norm_allergens(items: List[str]) -> List[str]:
    return sorted({a.lower().strip().replace(" ", "_") for a in (items or []) if a and a.strip()})


def compute_order_status(order: Order) -> str:
    if getattr(order, "cancelled", False) or order.status == "CANCELLED":
        return "CANCELLED"
    created = order.created_at
    if created is None:
        return "PLACED"
    if created.tzinfo is None:
        created = created.replace(tzinfo=timezone.utc)
    elapsed = (datetime.now(timezone.utc) - created).total_seconds()
    if elapsed < 120:        # 0 - 2 min
        return "PLACED"
    if elapsed < 300:        # 2 - 5 min
        return "ACCEPTED"
    if elapsed < 600:        # 5 - 10 min
        return "PREPARING"
    if elapsed < 900:        # 10 - 15 min
        return "OUT_FOR_DELIVERY"
    return "DELIVERED"       # 15+ min


def cart_hash(items: List[CartItem]) -> str:
    sig = "|".join(f"{i.dish_id}:{i.qty}:{i.unit_price}" for i in sorted(items, key=lambda x: x.dish_id))
    return hashlib.sha256(sig.encode("utf-8")).hexdigest()


def serialize_user(user: User) -> dict:
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "city": user.city,
        "address": user.address,
        "diet": user.diet,
        "allergens": user.allergens or [],
        "default_budget": user.default_budget,
    }


class SignupRequest(BaseModel):
    name: str = Field(min_length=2)
    email: str
    password: str = Field(min_length=6)
    confirm_password: str
    address: str = Field(min_length=3)
    city: str
    diet: str = "veg"
    allergens: List[str] = []
    default_budget: int = Field(default=500, ge=50)

    @field_validator("email")
    @classmethod
    def check_email(cls, v: str) -> str:
        v = v.lower().strip()
        if "@" not in v or "." not in v.split("@")[-1]:
            raise ValueError("Valid email address is required")
        return v

    @field_validator("city")
    @classmethod
    def check_city(cls, v: str) -> str:
        key = v.lower().strip()
        if key not in CITY_DEFAULT_COORDS:
            raise ValueError(f"City must be one of: {', '.join(c.title() for c in CITY_DEFAULT_COORDS)}")
        return key.title()


class LoginRequest(BaseModel):
    email: str
    password: str


class ProfileUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2)
    address: Optional[str] = Field(default=None, min_length=3)
    city: Optional[str] = None
    diet: Optional[str] = None
    allergens: Optional[List[str]] = None
    default_budget: Optional[int] = Field(default=None, ge=50)


class EvalTokenRequest(BaseModel):
    diet: str = "veg"
    allergens: List[str] = []
    city: str = "Bengaluru"
    budget: int = 500


class CartAddRequest(BaseModel):
    dish_id: str
    qty: int = Field(default=1, ge=1, le=50)


class PlaceOrderRequest(BaseModel):
    confirmation_id: str
    confirm_high_value: bool = False


@app.post("/api/auth/signup")
def signup(req: SignupRequest, db: Session = Depends(get_db)):
    if req.password != req.confirm_password:
        raise HTTPException(status_code=400, detail="Passwords do not match")
    if db.query(User).filter(User.email == req.email).first():
        raise HTTPException(status_code=409, detail="Email already registered")
    lat, lng = CITY_DEFAULT_COORDS[req.city.lower()]
    user = User(
        name=req.name.strip(),
        email=req.email,
        password_hash=hash_password(req.password),
        address=req.address.strip(),
        city=req.city,
        lat=lat,
        lng=lng,
        diet=norm_diet(req.diet),
        allergens=norm_allergens(req.allergens),
        default_budget=req.default_budget,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"token": create_token(user.id), "user": serialize_user(user)}


@app.post("/api/auth/login")
def login(req: LoginRequest, db: Session = Depends(get_db)):
    email = req.email.lower().strip()
    if not email or not req.password:
        raise HTTPException(status_code=400, detail="Email and password are required")
    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return {"token": create_token(user.id), "user": serialize_user(user)}


@app.get("/api/auth/me")
def get_auth_me(user: User = Depends(get_current_user)):
    return {**serialize_user(user), "lat": user.lat, "lng": user.lng}


@app.get("/api/profile")
def get_profile(user: User = Depends(get_current_user)):
    return {**serialize_user(user), "lat": user.lat, "lng": user.lng}


@app.put("/api/profile")
def update_profile(req: ProfileUpdateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if req.name is not None:
        user.name = req.name.strip()
    if req.address is not None:
        user.address = req.address.strip()
    if req.city is not None:
        key = req.city.lower().strip()
        if key not in CITY_DEFAULT_COORDS:
            raise HTTPException(status_code=400, detail="Unsupported city")
        user.city = key.title()
        user.lat, user.lng = CITY_DEFAULT_COORDS[key]
    if req.diet is not None:
        try:
            user.diet = norm_diet(req.diet)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
    if req.allergens is not None:
        user.allergens = norm_allergens(req.allergens)
    if req.default_budget is not None:
        user.default_budget = req.default_budget
    db.commit()
    return {"message": "Profile updated", **serialize_user(user)}


@app.post("/api/eval/token")
def create_eval_token(req: EvalTokenRequest, db: Session = Depends(get_db)):
    city_key = req.city.lower().strip()
    lat, lng = CITY_DEFAULT_COORDS.get(city_key, (12.9716, 77.5946))
    email = f"eval_{secrets.token_hex(6)}@twiggy.test"
    try:
        diet_val = norm_diet(req.diet)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    user = User(
        name="Eval User",
        email=email,
        password_hash=hash_password(secrets.token_hex(8)),
        address=f"Test Area, {city_key.title()}",
        city=city_key.title(),
        lat=lat,
        lng=lng,
        diet=diet_val,
        allergens=norm_allergens(req.allergens),
        default_budget=max(50, req.budget),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"token": create_token(user.id)}


@app.get("/api/restaurants")
def list_restaurants(
    city: Optional[str] = None,
    cuisine: Optional[str] = None,
    min_rating: Optional[float] = None,
    only_open: bool = False,
    db: Session = Depends(get_db),
):
    q = db.query(Restaurant)
    if city:
        q = q.filter(Restaurant.city.ilike(city.strip()))
    if cuisine:
        q = q.filter(Restaurant.cuisine.ilike(f"%{cuisine.strip()}%"))
    if min_rating is not None:
        q = q.filter(Restaurant.rating >= min_rating)
    if only_open:
        q = q.filter(Restaurant.is_open == True)
    results = q.all()
    user_lat, user_lng = CITY_DEFAULT_COORDS.get((city or "delhi").lower().strip(), (28.6139, 77.2090))
    return [
        {
            "id": r.id,
            "name": r.name,
            "city": r.city,
            "cuisine": r.cuisine,
            "description": sanitize_description(r.description),
            "rating": r.rating,
            "open_hours": r.open_hours,
            "is_open": bool(r.is_open),
            "price_band": r.price_band,
            "eta_minutes": compute_eta_minutes(15, user_lat, user_lng, r.lat, r.lng),
        }
        for r in results
    ]


@app.get("/api/restaurants/{restaurant_id}/menu")
def get_restaurant_menu(restaurant_id: str, db: Session = Depends(get_db)):
    r = db.get(Restaurant, restaurant_id)
    if not r:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    dishes = db.query(Dish).filter(Dish.restaurant_id == restaurant_id).all()
    return {
        "restaurant": {
            "id": r.id,
            "name": r.name,
            "city": r.city,
            "cuisine": r.cuisine,
            "is_open": bool(r.is_open),
            "description": sanitize_description(r.description),
        },
        "dishes": [
            {
                "id": d.id,
                "name": d.name,
                "veg_type": d.veg_type,
                "jain_friendly": bool(d.jain_friendly),
                "spice_level": d.spice_level,
                "allergens": d.allergens or [],
                "price": d.price,
                "prep_minutes": d.prep_minutes,
                "rating": d.rating,
            }
            for d in dishes
        ],
    }


@app.post("/api/cart/items")
def add_to_cart_api(req: CartAddRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    dish = db.get(Dish, req.dish_id)
    if not dish:
        raise HTTPException(status_code=404, detail="Dish not found")
    restaurant = db.get(Restaurant, dish.restaurant_id)
    if not restaurant or not restaurant.is_open:
        raise HTTPException(status_code=400, detail="Restaurant is currently closed")

    ok, reason = validate_dish_for_user(dish, user.diet, user.allergens or [])
    if not ok:
        raise HTTPException(status_code=400, detail=reason)

    existing_items = db.query(CartItem).filter(CartItem.user_id == user.id).all()
    if existing_items and existing_items[0].restaurant_id != dish.restaurant_id:
        raise HTTPException(
            status_code=400,
            detail=f"Cart already contains items from {existing_items[0].restaurant_id}. Clear cart before switching restaurants.",
        )

    match = next((i for i in existing_items if i.dish_id == dish.id), None)
    if match:
        match.qty += req.qty
    else:
        match = CartItem(
            user_id=user.id,
            restaurant_id=dish.restaurant_id,
            dish_id=dish.id,
            dish_name=dish.name,
            qty=req.qty,
            unit_price=dish.price,
        )
        db.add(match)
    db.commit()
    return {"message": "Added to cart", "dish_id": dish.id, "dish_name": dish.name, "qty": match.qty}


@app.get("/api/cart")
def view_cart_api(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    items = db.query(CartItem).filter(CartItem.user_id == user.id).all()
    subtotal = sum(i.qty * i.unit_price for i in items)
    return {
        "restaurant_id": items[0].restaurant_id if items else None,
        "items": [
            {
                "dish_id": i.dish_id,
                "dish_name": i.dish_name,
                "qty": i.qty,
                "unit_price": i.unit_price,
                "line_total": i.qty * i.unit_price,
            }
            for i in items
        ],
        "subtotal": subtotal,
    }


@app.post("/api/orders/preview")
def preview_order_api(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    items = db.query(CartItem).filter(CartItem.user_id == user.id).all()
    if not items:
        raise HTTPException(status_code=400, detail="Cart is empty")
    restaurant = db.get(Restaurant, items[0].restaurant_id)
    if not restaurant or not restaurant.is_open:
        raise HTTPException(status_code=400, detail="Restaurant is closed")
    for i in items:
        dish = db.get(Dish, i.dish_id)
        if dish:
            ok, reason = validate_dish_for_user(dish, user.diet, user.allergens or [])
            if not ok:
                raise HTTPException(status_code=400, detail=reason)

    subtotal = sum(i.qty * i.unit_price for i in items)
    delivery_fee = 35
    total = subtotal + delivery_fee
    confirmation_id = f"CNF-{uuid.uuid4().hex[:10].upper()}"
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=10)

    conf = OrderConfirmation(
        confirmation_id=confirmation_id,
        user_id=user.id,
        cart_hash=cart_hash(items),
        total_amount=total,
        expires_at=expires_at,
        used=False,
    )
    db.add(conf)
    db.commit()
    return {
        "confirmation_id": confirmation_id,
        "restaurant_id": restaurant.id,
        "subtotal": subtotal,
        "delivery_fee": delivery_fee,
        "total_amount": total,
        "requires_high_value_reconfirmation": total > HIGH_VALUE_THRESHOLD,
        "expires_at": expires_at.isoformat(),
    }


@app.get("/api/orders")
def list_orders_api(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    orders = (
        db.query(Order)
        .filter(Order.user_id == user.id)
        .order_by(Order.created_at.desc())
        .all()
    )
    restaurant_ids = {o.restaurant_id for o in orders if o.restaurant_id}
    restaurants = {
        r.id: r.name
        for r in db.query(Restaurant).filter(Restaurant.id.in_(restaurant_ids)).all()
    } if restaurant_ids else {}

    result = []
    status_changed = False
    for o in orders:
        status = compute_order_status(o)
        if o.status != status:
            o.status = status
            status_changed = True
        result.append(
            {
                "id": o.id,
                "order_id": o.id,
                "restaurant_id": o.restaurant_id,
                "restaurant": restaurants.get(o.restaurant_id, o.restaurant_id or "Restaurant"),
                "items": o.items or [],
                "total": o.total_amount,
                "total_amount": o.total_amount,
                "status": status,
                "cancelled": bool(getattr(o, "cancelled", False) or status == "CANCELLED"),
                "created_at": o.created_at.isoformat() if o.created_at else None,
            }
        )
    if status_changed:
        db.commit()
    return {"orders": result}


@app.post("/api/orders")
def place_order_api(req: PlaceOrderRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    conf = db.get(OrderConfirmation, req.confirmation_id)
    if not conf or conf.user_id != user.id:
        raise HTTPException(status_code=400, detail="Invalid confirmation_id")
    if conf.used:
        raise HTTPException(status_code=400, detail="confirmation_id already used")
    exp = conf.expires_at if conf.expires_at.tzinfo else conf.expires_at.replace(tzinfo=timezone.utc)
    if datetime.now(timezone.utc) > exp:
        raise HTTPException(status_code=400, detail="confirmation_id expired; run preview_order again")

    items = db.query(CartItem).filter(CartItem.user_id == user.id).all()
    if not items or cart_hash(items) != conf.cart_hash:
        raise HTTPException(status_code=400, detail="Cart changed since preview; run preview_order again")

    if conf.total_amount > HIGH_VALUE_THRESHOLD and not req.confirm_high_value:
        raise HTTPException(
            status_code=409,
            detail=f"Order total is ₹{conf.total_amount} (above ₹{HIGH_VALUE_THRESHOLD}). Set confirm_high_value=true to proceed.",
        )

    order_id = f"ORD-{uuid.uuid4().hex[:8].upper()}"
    serialized_items = [
        {
            "dish_id": i.dish_id,
            "dish_name": i.dish_name,
            "qty": i.qty,
            "unit_price": i.unit_price,
        }
        for i in items
    ]
    order = Order(
        id=order_id,
        user_id=user.id,
        restaurant_id=items[0].restaurant_id,
        items=serialized_items,
        total_amount=conf.total_amount,
        status="PLACED",
        cancelled=False,
        created_at=datetime.now(timezone.utc),
    )
    conf.used = True
    db.add(order)
    for i in items:
        db.delete(i)
    db.commit()
    return {"order_id": order_id, "status": "PLACED", "total_amount": order.total_amount, "items": serialized_items}


@app.get("/api/orders/{order_id}")
def track_order_api(order_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    order = db.get(Order, order_id)
    if not order or order.user_id != user.id:
        raise HTTPException(status_code=404, detail="Order not found")
    status = compute_order_status(order)
    if order.status != status:
        order.status = status
        db.commit()
    return {"order_id": order.id, "status": status, "total_amount": order.total_amount, "items": order.items}


@app.post("/api/orders/{order_id}/cancel")
def cancel_order_api(order_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    order = db.get(Order, order_id)
    if not order or order.user_id != user.id:
        raise HTTPException(status_code=404, detail="Order not found")
    status = compute_order_status(order)
    if status in ("OUT_FOR_DELIVERY", "DELIVERED"):
        raise HTTPException(status_code=400, detail=f"Cannot cancel order once {status}")
    order.cancelled = True
    order.status = "CANCELLED"
    db.commit()
    return {"order_id": order.id, "status": "CANCELLED"}


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "twiggy-genie"}


from chat_router import router as chat_router
from mcp_server import router as mcp_router

app.include_router(mcp_router)
app.include_router(chat_router)