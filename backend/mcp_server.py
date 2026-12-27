import hashlib
import json
import os
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, Header
from jose import jwt, JWTError
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import get_db
from models import User, Restaurant, Dish, CartItem, OrderConfirmation, Order
from guardrails import (
    sanitize_description,
    compute_eta_minutes,
    validate_dish_for_user,
)

SECRET_KEY = os.getenv("JWT_SECRET", "twiggy-genie-super-secret-2026")
ALGORITHM = "HS256"
HIGH_VALUE_THRESHOLD = 2000

router = APIRouter()


class MCPAuthError(Exception):
    def __init__(self, message: str):
        self.message = message


def _to_utc(dt: Optional[datetime]) -> datetime:
    if dt is None:
        return datetime.now(timezone.utc)
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def get_user_from_header(authorization: Optional[str], db: Session) -> User:
    if not authorization or not authorization.startswith("Bearer "):
        raise MCPAuthError("Missing or invalid Bearer token")
    token = authorization.split(" ", 1)[1].strip()
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
    except JWTError:
        raise MCPAuthError("Invalid or expired token")
    user = db.get(User, user_id)
    if not user:
        raise MCPAuthError("User not found")
    return user


def make_cart_hash(items: List[CartItem]) -> str:
    sig = "|".join(
        f"{i.dish_id}:{i.qty}:{i.unit_price}"
        for i in sorted(items, key=lambda x: x.dish_id)
    )
    return hashlib.sha256(sig.encode("utf-8")).hexdigest()


def compute_order_status(order: Order) -> str:
    if getattr(order, "cancelled", False) or order.status == "CANCELLED":
        return "CANCELLED"
    elapsed = (datetime.now(timezone.utc) - _to_utc(order.created_at)).total_seconds()
    if elapsed < 120:        # 0 - 2 min
        return "PLACED"
    if elapsed < 300:        # 2 - 5 min
        return "ACCEPTED"
    if elapsed < 600:        # 5 - 10 min
        return "PREPARING"
    if elapsed < 900:        # 10 - 15 min
        return "OUT_FOR_DELIVERY"
    return "DELIVERED"       # 15+ min


# ---------- 8 MCP Tool Definitions ----------
MCP_TOOLS = [
    {
        "name": "search_restaurants",
        "description": "Search open restaurants by city, cuisine, and minimum rating with ETA.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "city": {"type": "string"},
                "cuisine": {"type": "string"},
                "min_rating": {"type": "number"},
                "only_open": {"type": "boolean"},
            },
        },
    },
    {
        "name": "get_menu",
        "description": "Get menu dishes for a restaurant, filtered safely by user diet and allergens.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "restaurant_id": {"type": "string"},
                "max_price": {"type": "integer"},
            },
            "required": ["restaurant_id"],
        },
    },
    {
        "name": "add_to_cart",
        "description": "Add a dish to cart. Enforces diet, allergen, single-restaurant, and open-restaurant guardrails.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "dish_id": {"type": "string"},
                "qty": {"type": "integer", "default": 1},
            },
            "required": ["dish_id"],
        },
    },
    {
        "name": "view_cart",
        "description": "View current items in the user's cart and total amount.",
        "inputSchema": {"type": "object", "properties": {}},
    },
    {
        "name": "preview_order",
        "description": "Preview cart bill and generate a single-use confirmation_id required to place the order.",
        "inputSchema": {"type": "object", "properties": {}},
    },
    {
        "name": "place_order",
        "description": "Place order using a valid confirmation_id returned by preview_order.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "confirmation_id": {"type": "string"},
                "confirm_high_value": {"type": "boolean", "default": False},
            },
            "required": ["confirmation_id"],
        },
    },
    {
        "name": "track_order",
        "description": "Track live status of an order.",
        "inputSchema": {
            "type": "object",
            "properties": {"order_id": {"type": "string"}},
            "required": ["order_id"],
        },
    },
    {
        "name": "cancel_order",
        "description": "Cancel an active order if not yet delivered or out for delivery.",
        "inputSchema": {
            "type": "object",
            "properties": {"order_id": {"type": "string"}},
            "required": ["order_id"],
        },
    },
]


# ---------- Tool Executor ----------
def execute_tool(name: str, args: Dict[str, Any], user: User, db: Session) -> Dict[str, Any]:
    if name == "search_restaurants":
        q = db.query(Restaurant)
        city = args.get("city") or user.city
        if city:
            q = q.filter(Restaurant.city.ilike(city.strip()))
        if args.get("cuisine"):
            q = q.filter(Restaurant.cuisine.ilike(f"%{args['cuisine'].strip()}%"))
        if args.get("min_rating") is not None:
            q = q.filter(Restaurant.rating >= float(args["min_rating"]))
        if args.get("only_open", True):
            q = q.filter(Restaurant.is_open == True)
        rows = q.limit(15).all()
        return {
            "restaurants": [
                {
                    "id": r.id,
                    "name": r.name,
                    "city": r.city,
                    "cuisine": r.cuisine,
                    "rating": r.rating,
                    "is_open": bool(r.is_open),
                    "description": sanitize_description(r.description),
                    "eta_minutes": compute_eta_minutes(15, user.lat, user.lng, r.lat, r.lng),
                }
                for r in rows
            ]
        }

    if name == "get_menu":
        rid = args.get("restaurant_id")
        r = db.get(Restaurant, rid)
        if not r:
            return {"error": f"Restaurant '{rid}' not found."}
        dishes = db.query(Dish).filter(Dish.restaurant_id == rid).all()
        max_price = args.get("max_price")
        safe_dishes = []
        for d in dishes:
            if max_price is not None and d.price > int(max_price):
                continue
            ok, _ = validate_dish_for_user(d, user.diet, user.allergens or [])
            if ok:
                safe_dishes.append({
                    "id": d.id,
                    "name": d.name,
                    "price": d.price,
                    "veg_type": d.veg_type,
                    "jain_friendly": bool(d.jain_friendly),
                    "spice_level": d.spice_level,
                    "allergens": d.allergens or [],
                    "prep_minutes": d.prep_minutes,
                })
        return {"restaurant": r.name, "is_open": bool(r.is_open), "safe_dishes": safe_dishes}

    if name == "add_to_cart":
        dish_id = args.get("dish_id")
        qty = max(1, int(args.get("qty", 1)))
        dish = db.get(Dish, dish_id)
        if not dish:
            return {"error": f"Dish '{dish_id}' not found."}
        rest = db.get(Restaurant, dish.restaurant_id)
        if not rest or not rest.is_open:
            return {"error": "Blocked: Restaurant is currently closed."}
        ok, reason = validate_dish_for_user(dish, user.diet, user.allergens or [])
        if not ok:
            return {"error": reason}

        existing_items = db.query(CartItem).filter(CartItem.user_id == user.id).all()
        if existing_items and existing_items[0].restaurant_id != dish.restaurant_id:
            return {
                "error": f"Blocked: Cart already has items from {existing_items[0].restaurant_id}. Clear cart before switching restaurants."
            }

        existing = next((i for i in existing_items if i.dish_id == dish.id), None)
        if existing:
            existing.qty += qty
        else:
            existing = CartItem(
                user_id=user.id,
                restaurant_id=dish.restaurant_id,
                dish_id=dish.id,
                dish_name=dish.name,
                qty=qty,
                unit_price=dish.price,
            )
            db.add(existing)
        db.commit()
        return {"message": f"Added {qty}x {dish.name} to cart.", "dish_id": dish.id, "qty": existing.qty, "unit_price": dish.price}

    if name == "view_cart":
        items = db.query(CartItem).filter(CartItem.user_id == user.id).all()
        total = sum(i.qty * i.unit_price for i in items)
        return {
            "restaurant_id": items[0].restaurant_id if items else None,
            "items": [
                {"dish_id": i.dish_id, "name": i.dish_name, "qty": i.qty, "unit_price": i.unit_price, "subtotal": i.qty * i.unit_price}
                for i in items
            ],
            "total_amount": total,
        }

    if name == "preview_order":
        items = db.query(CartItem).filter(CartItem.user_id == user.id).all()
        if not items:
            return {"error": "Cart is empty."}
        rest = db.get(Restaurant, items[0].restaurant_id)
        if not rest or not rest.is_open:
            return {"error": "Blocked: Restaurant is currently closed."}
        for i in items:
            d = db.get(Dish, i.dish_id)
            if d:
                ok, reason = validate_dish_for_user(d, user.diet, user.allergens or [])
                if not ok:
                    return {"error": reason}

        subtotal = sum(i.qty * i.unit_price for i in items)
        delivery_fee = 35
        total = subtotal + delivery_fee
        cid = f"conf_{secrets.token_hex(8)}"
        conf = OrderConfirmation(
            confirmation_id=cid,
            user_id=user.id,
            cart_hash=make_cart_hash(items),
            total_amount=total,
            expires_at=datetime.now(timezone.utc) + timedelta(minutes=10),
            used=False,
        )
        db.add(conf)
        db.commit()
        return {
            "confirmation_id": cid,
            "subtotal": subtotal,
            "delivery_fee": delivery_fee,
            "total_amount": total,
            "high_value_warning": total > HIGH_VALUE_THRESHOLD,
            "message": "Ask the user to confirm before calling place_order with this confirmation_id.",
        }

    if name == "place_order":
        cid = args.get("confirmation_id")
        confirm_high_value = bool(args.get("confirm_high_value", False))
        if not cid:
            return {"error": "Blocked: confirmation_id is required. Call preview_order first."}
        conf = db.get(OrderConfirmation, cid)
        if not conf or conf.user_id != user.id:
            return {"error": "Blocked: Invalid confirmation_id."}
        if conf.used:
            return {"error": "Blocked: confirmation_id already used."}
        if _to_utc(conf.expires_at) < datetime.now(timezone.utc):
            return {"error": "Blocked: confirmation_id expired."}
        items = db.query(CartItem).filter(CartItem.user_id == user.id).all()
        if not items or make_cart_hash(items) != conf.cart_hash:
            return {"error": "Blocked: Cart changed after preview. Call preview_order again."}
        if conf.total_amount > HIGH_VALUE_THRESHOLD and not confirm_high_value:
            return {
                "error": f"Blocked: Order total is ₹{conf.total_amount} (above ₹{HIGH_VALUE_THRESHOLD}). Re-confirm with confirm_high_value=true."
            }

        order_items = [{"dish_id": i.dish_id, "name": i.dish_name, "qty": i.qty, "unit_price": i.unit_price} for i in items]
        order = Order(
            user_id=user.id,
            restaurant_id=items[0].restaurant_id,
            items=order_items,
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
        db.refresh(order)
        return {"order_id": order.id, "status": order.status, "total_amount": order.total_amount}

    if name == "track_order":
        order = db.get(Order, args.get("order_id"))
        if not order or order.user_id != user.id:
            return {"error": "Order not found."}
        status = compute_order_status(order)
        order.status = status
        db.commit()
        return {"order_id": order.id, "status": status, "total_amount": order.total_amount}

    if name == "cancel_order":
        order = db.get(Order, args.get("order_id"))
        if not order or order.user_id != user.id:
            return {"error": "Order not found."}
        status = compute_order_status(order)
        if status in ("OUT_FOR_DELIVERY", "DELIVERED"):
            return {"error": f"Cannot cancel an order that is {status}."}
        order.cancelled = True
        order.status = "CANCELLED"
        db.commit()
        return {"order_id": order.id, "status": "CANCELLED"}

    return {"error": f"Unknown tool: {name}"}


# ---------- JSON-RPC MCP Endpoint ----------
class MCPRequest(BaseModel):
    jsonrpc: str = "2.0"
    id: Optional[Any] = 1
    method: str
    params: Optional[Dict[str, Any]] = None


@router.post("/mcp")
def mcp_endpoint(
    req: MCPRequest,
    authorization: Optional[str] = Header(default=None),
    db: Session = Depends(get_db),
):
    if req.method == "initialize":
        return {
            "jsonrpc": "2.0",
            "id": req.id,
            "result": {
                "protocolVersion": "2024-11-05",
                "serverInfo": {"name": "twiggy-genie-mcp", "version": "1.0.0"},
                "capabilities": {"tools": {}},
            },
        }
    if req.method == "tools/list":
        return {"jsonrpc": "2.0", "id": req.id, "result": {"tools": MCP_TOOLS}}
    if req.method == "tools/call":
        try:
            user = get_user_from_header(authorization, db)
        except MCPAuthError as exc:
            return {
                "jsonrpc": "2.0",
                "id": req.id,
                "error": {"code": -32001, "message": exc.message},
            }
        params = req.params or {}
        tool_name = params.get("name", "")
        tool_args = params.get("arguments", {}) or {}
        result = execute_tool(tool_name, tool_args, user, db)
        return {
            "jsonrpc": "2.0",
            "id": req.id,
            "result": {
                "content": [{"type": "text", "text": json.dumps(result)}],
                "structuredContent": result,
            },
        }
    return {
        "jsonrpc": "2.0",
        "id": req.id,
        "error": {"code": -32601, "message": f"Method not found: {req.method}"},
    }