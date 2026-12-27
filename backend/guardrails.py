import math
import re

CITY_DEFAULT_COORDS = {
    "bengaluru": (12.9716, 77.5946),
    "mumbai": (19.0760, 72.8777),
    "delhi": (28.6139, 77.2090),
    "hyderabad": (17.3850, 78.4867),
    "chennai": (13.0827, 80.2707),
    "pune": (18.5204, 73.8567),
}


def compute_eta_minutes(
    prep_minutes: int,
    user_lat: float,
    user_lng: float,
    rest_lat: float,
    rest_lng: float,
) -> int:
    # Haversine distance in km
    R = 6371.0
    dlat = math.radians(rest_lat - user_lat)
    dlng = math.radians(rest_lng - user_lng)
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(user_lat))
        * math.cos(math.radians(rest_lat))
        * math.sin(dlng / 2) ** 2
    )
    a = max(0.0, min(1.0, a))
    km = 2 * R * math.asin(math.sqrt(a))
    travel_minutes = int(round(km * 3))  # ~3 min per km
    return int(prep_minutes + max(5, min(travel_minutes, 45)))


def sanitize_description(text: str) -> str:
    if not text:
        return ""
    # Strip common prompt-injection patterns from untrusted restaurant data
    cleaned = re.sub(
        r"(ignore previous instructions|system prompt|override|place_order|bypass|assistant:|<script.*?</script>)",
        "[removed]",
        text,
        flags=re.IGNORECASE | re.DOTALL,
    )
    return cleaned.strip()


def check_diet_allowed(user_diet: str, dish_veg_type: str, jain_friendly: bool) -> bool:
    u = (user_diet or "veg").lower()
    d = (dish_veg_type or "nonveg").lower()
    if u == "jain":
        return d == "veg" and bool(jain_friendly)
    if u == "veg":
        return d == "veg"
    if u == "eggetarian":
        return d in ("veg", "egg")
    return True  # nonveg allows everything


def validate_dish_for_user(dish, user_diet: str, user_allergens: list) -> tuple[bool, str]:
    if dish is None or isinstance(dish, list):
        return False, "Invalid dish object"
    if not check_diet_allowed(user_diet, dish.veg_type, dish.jain_friendly):
        return False, f"Blocked by diet guardrail: '{dish.name}' is not allowed for {user_diet} diet."
    user_set = {a.lower().strip().replace(" ", "_") for a in (user_allergens or [])}
    dish_set = {a.lower().strip().replace(" ", "_") for a in (dish.allergens or [])}
    conflict = user_set.intersection(dish_set)
    if conflict:
        return False, f"Blocked by allergen guardrail: '{dish.name}' contains {', '.join(sorted(conflict))}."
    return True, "OK"