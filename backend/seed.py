import json
from pathlib import Path
from database import Base, engine, SessionLocal
from models import Restaurant, Dish

DATA_DIR = Path(__file__).parent / "data"

def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    rest_file = DATA_DIR / "restaurants.json"
    dish_file = DATA_DIR / "dishes.json"

    if not rest_file.exists() or not dish_file.exists():
        print("ERROR: restaurants.json ya dishes.json backend/data/ mein nahi mila!")
        return

    restaurants = json.loads(rest_file.read_text(encoding="utf-8"))
    dishes = json.loads(dish_file.read_text(encoding="utf-8"))

    # Seed restaurants
    existing_r = db.query(Restaurant).count()
    if existing_r == 0:
        for r in restaurants:
            db.add(Restaurant(
                id=str(r["id"]),
                name=r["name"],
                city=r["city"],
                cuisine=r.get("cuisine", ""),
                description=r.get("description", ""),
                rating=float(r.get("rating", 4.0)),
                open_hours=r.get("open_hours", "09:00-23:00"),
                is_open=bool(r.get("is_open", True)),
                price_band=r.get("price_band", "medium"),
                lat=float(r.get("lat", 12.9716)),
                lng=float(r.get("lng", 77.5946)),
            ))
        db.commit()
        print(f"Loaded {len(restaurants)} restaurants.")
    else:
        print(f"Restaurants already seeded ({existing_r}).")

    # Seed dishes
    existing_d = db.query(Dish).count()
    if existing_d == 0:
        for d in dishes:
            db.add(Dish(
                id=str(d["id"]),
                restaurant_id=str(d["restaurant_id"]),
                name=d["name"],
                veg_type=d.get("veg_type", "veg"),
                jain_friendly=bool(d.get("jain_friendly", False)),
                spice_level=d.get("spice_level", "medium"),
                allergens=d.get("allergens", []),
                price=int(d.get("price", 150)),
                prep_minutes=int(d.get("prep_minutes", 20)),
                rating=float(d.get("rating", 4.0)),
            ))
        db.commit()
        print(f"Loaded {len(dishes)} dishes.")
    else:
        print(f"Dishes already seeded ({existing_d}).")

    db.close()

if __name__ == "__main__":
    seed()