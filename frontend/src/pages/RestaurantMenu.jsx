import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

const API_BASE =
  import.meta?.env?.VITE_API_BASE_URL || "http://[https://twiggy-genie-backend-024v.onrender.com](https://twiggy-genie-backend-024v.onrender.com)";

const FALLBACK_DISHES = (restaurantId) => [
  {
    id: `${restaurantId}-D1`,
    name: "Masala Dosa",
    price: 120,
    veg_type: "veg",
    jain_friendly: false,
    spice_level: 2,
    prep_minutes: 15,
    allergens: [],
  },
  {
    id: `${restaurantId}-D2`,
    name: "Paneer Tikka Masala",
    price: 240,
    veg_type: "veg",
    jain_friendly: false,
    spice_level: 3,
    prep_minutes: 20,
    allergens: ["dairy"],
  },
  {
    id: `${restaurantId}-D3`,
    name: "Egg Curry Masala",
    price: 190,
    veg_type: "egg",
    jain_friendly: false,
    spice_level: 3,
    prep_minutes: 18,
    allergens: ["egg"],
  },
  {
    id: `${restaurantId}-D4`,
    name: "Hyderabadi Chicken Biryani",
    price: 280,
    veg_type: "non_veg",
    jain_friendly: false,
    spice_level: 4,
    prep_minutes: 25,
    allergens: [],
  },
  {
    id: `${restaurantId}-D5`,
    name: "Jain Thali (No Onion/Garlic)",
    price: 210,
    veg_type: "veg",
    jain_friendly: true,
    spice_level: 1,
    prep_minutes: 15,
    allergens: [],
  },
];

const pickDishImage = (dish = {}, restaurant = {}) => {
  const n = String(dish.name || "").toLowerCase();
  const c = String(restaurant.cuisine || "").toLowerCase();
  const vegType = String(dish.veg_type || "").toLowerCase();

  if (dish.jain_friendly || n.includes("jain")) return "/jain_thali.png";
  if (vegType === "egg" || n.includes("egg") || n.includes("anda")) {
    return "/egg_curry.png";
  }
  if (
    vegType === "non_veg" ||
    vegType === "non-veg" ||
    n.includes("chicken") ||
    n.includes("mutton") ||
    n.includes("keema")
  ) {
    return "/nonveg_biryani.png";
  }
  if (n.includes("chole") || n.includes("bhature") || n.includes("kulcha")) {
    return "/chole_bhature.png";
  }
  if (n.includes("pav bhaji") || n.includes("vada pav")) return "/pav_bhaji.png";
  if (
    n.includes("samosa") ||
    n.includes("kachori") ||
    n.includes("chaat") ||
    n.includes("puri") ||
    n.includes("dabeli")
  ) {
    return "/samosa.png";
  }
  if (n.includes("fried rice") || n.includes("manchurian") || n.includes("schezwan")) {
    return "/fried_rice.png";
  }
  if (n.includes("noodle") || n.includes("hakka")) return "/chinese.png";
  if (n.includes("dosa") || n.includes("idli") || n.includes("vada") || n.includes("upma")) {
    return "/dosa.png";
  }
  if (n.includes("biryani")) return "/biryani.png";
  if (
    n.includes("salad") ||
    n.includes("bowl") ||
    n.includes("sprouts") ||
    n.includes("quinoa") ||
    n.includes("khichdi")
  ) {
    return "/healthy.png";
  }
  if (n.includes("paneer") || n.includes("dal") || n.includes("paratha") || n.includes("rogan")) {
    return "/paneer.png";
  }
  if (n.includes("thali")) return "/thali.png";
  if (n.includes("lassi") || n.includes("shake") || n.includes("juice")) return "/lassi.png";
  if (
    n.includes("gulab") ||
    n.includes("rasmalai") ||
    n.includes("brownie") ||
    n.includes("custard") ||
    n.includes("chikki")
  ) {
    return "/desserts.png";
  }
  if (n.includes("prawn") || n.includes("fish") || n.includes("crab")) return "/seafood.png";
  if (n.includes("pizza")) return "/pizza.png";

  if (c.includes("chinese")) return "/chinese.png";
  if (c.includes("healthy")) return "/healthy.png";
  if (c.includes("biryani")) return "/biryani.png";
  if (c.includes("south indian")) return "/dosa.png";
  if (c.includes("north indian")) return "/thali.png";
  if (c.includes("desserts")) return "/desserts.png";
  if (c.includes("seafood")) return "/seafood.png";
  return "/chaat.png";
};

function saveLocalCartItem(item) {
  try {
    const keys = ["twiggy_last_cart_items", "twiggy_cart_items"];
    for (const key of keys) {
      const prev = JSON.parse(localStorage.getItem(key) || "[]");
      const list = Array.isArray(prev) ? prev : [];
      const idx = list.findIndex(
        (x) =>
          String(x.dish_id ?? x.id) === String(item.dish_id) &&
          String(x.restaurant_id) === String(item.restaurant_id)
      );
      if (idx >= 0) {
        list[idx] = {
          ...list[idx],
          qty: (Number(list[idx].qty) || 1) + 1,
          quantity: (Number(list[idx].quantity) || Number(list[idx].qty) || 1) + 1,
        };
      } else {
        list.push({ ...item, quantity: item.qty });
      }
      localStorage.setItem(key, JSON.stringify(list));
    }
    window.dispatchEvent(new Event("twiggy-cart-updated"));
  } catch {}
}

export default function RestaurantMenu() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [restaurant, setRestaurant] = useState(null);
  const [dishes, setDishes] = useState([]);
  const [onlyVeg, setOnlyVeg] = useState(false);
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState("");
  const [cartQty, setCartQty] = useState(0);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const syncLocalCount = () => {
      try {
        const items = JSON.parse(localStorage.getItem("twiggy_last_cart_items") || "[]");
        const total = Array.isArray(items)
          ? items.reduce((sum, i) => sum + (Number(i.qty || i.quantity) || 1), 0)
          : 0;
        setCartQty(total);
      } catch {}
    };
    syncLocalCount();
    window.addEventListener("twiggy-cart-updated", syncLocalCount);
    return () => window.removeEventListener("twiggy-cart-updated", syncLocalCount);
  }, []);

  useEffect(() => {
    const token =
      localStorage.getItem("token") || localStorage.getItem("access_token");
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    async function load() {
      setLoading(true);
      setError("");
      try {
        let restObj = null;
        const rRes = await fetch(`${API_BASE}/api/restaurants/${id}`, { headers }).catch(
          () => null
        );
        if (rRes && rRes.ok) {
          restObj = await rRes.json();
        } else {
          const allRes = await fetch(`${API_BASE}/api/restaurants`, { headers }).catch(
            () => null
          );
          const all = allRes && allRes.ok ? await allRes.json() : [];
          const list = Array.isArray(all) ? all : all?.restaurants || [];
          restObj = list.find((r) => String(r.id) === String(id)) || null;
        }
        setRestaurant(restObj);

        const endpoints = [
          `${API_BASE}/api/restaurants/${id}/dishes`,
          `${API_BASE}/api/dishes?restaurant_id=${id}`,
          `${API_BASE}/api/menu?restaurant_id=${id}`,
          `${API_BASE}/api/restaurants/${id}/menu`,
        ];

        let loaded = Array.isArray(restObj?.dishes) ? restObj.dishes : [];
        for (const url of endpoints) {
          if (loaded.length > 0) break;
          const res = await fetch(url, { headers }).catch(() => null);
          if (res && res.ok) {
            const data = await res.json().catch(() => null);
            const arr = Array.isArray(data)
              ? data
              : data?.dishes || data?.items || data?.menu || [];
            if (Array.isArray(arr) && arr.length > 0) {
              loaded = arr;
              break;
            }
          }
        }

        setDishes(loaded.length > 0 ? loaded : FALLBACK_DISHES(id));
      } catch (e) {
        setError(e.message || "Could not load menu");
        setDishes(FALLBACK_DISHES(id));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  async function handleAddToCart(dish) {
    setToast("");
    setError("");
    setAddingId(dish.id);

    const localItem = {
      restaurant_id: id,
      restaurant_name: restaurant?.name || id,
      dish_id: dish.id,
      name: dish.name,
      price: Number(dish.price) || 150,
      qty: 1,
    };

    try {
      const token =
        localStorage.getItem("token") || localStorage.getItem("access_token");
      let backendSaved = false;

      if (token) {
        const payloads = [
          { restaurant_id: id, dish_id: dish.id, qty: 1 },
          { restaurant_id: id, dish_id: dish.id, quantity: 1 },
        ];
        const urls = [
          `${API_BASE}/api/cart/items`,
          `${API_BASE}/api/cart`,
          `${API_BASE}/api/cart/add`,
        ];

        for (const url of urls) {
          for (const body of payloads) {
            const res = await fetch(url, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify(body),
            }).catch(() => null);
            if (res && res.ok) {
              backendSaved = true;
              break;
            }
          }
          if (backendSaved) break;
        }
      }

      // Always sync local cart backup so /cart never appears empty
      saveLocalCartItem(localItem);
      setCartQty((prev) => prev + 1);

      setToast(
        backendSaved
          ? `${dish.name} cart & backend mein add ho gaya.`
          : `${dish.name} local cart mein add ho gaya (login/backend sync pending).`
      );
    } catch (e) {
      saveLocalCartItem(localItem);
      setCartQty((prev) => prev + 1);
      setError(e.message || "Backend sync failed, local cart updated.");
    } finally {
      setAddingId("");
    }
  }

  const visibleDishes = onlyVeg
    ? dishes.filter((d) => String(d.veg_type).toLowerCase() === "veg")
    : dishes;

  const bannerImg = pickDishImage({}, restaurant || {});

  return (
    <div
      style={{
        padding: "20px 16px",
        maxWidth: "1080px",
        margin: "0 auto",
        fontFamily: "Inter, system-ui, sans-serif",
        overflowX: "hidden",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "16px",
          gap: "10px",
          flexWrap: "wrap",
        }}
      >
        <button
          onClick={() => navigate("/restaurants")}
          style={{
            padding: "8px 14px",
            borderRadius: "8px",
            border: "1px solid #DDD6FE",
            background: "#fff",
            cursor: "pointer",
            fontWeight: 600,
          }}
        >
          ← Back to Restaurants
        </button>
        <button
          onClick={() => navigate("/cart")}
          style={{
            padding: "9px 16px",
            borderRadius: "8px",
            border: "none",
            background: "#5B21B6",
            color: "#fff",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Go to Cart &amp; Order ({cartQty}) →
        </button>
      </div>

      {loading ? (
        <p>Loading menu...</p>
      ) : (
        <>
          <div
            style={{
              display: "flex",
              gap: "16px",
              background: "#fff",
              padding: "16px",
              borderRadius: "16px",
              border: "1px solid #EDE9FE",
              marginBottom: "18px",
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            <img
              src={bannerImg}
              alt={restaurant?.name || id}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = "/thali.png";
              }}
              style={{
                width: "104px",
                height: "104px",
                objectFit: "cover",
                borderRadius: "12px",
                flexShrink: 0,
              }}
            />
            <div style={{ flex: 1, minWidth: "200px" }}>
              <h1 style={{ margin: 0, fontSize: "21px", color: "#140B38" }}>
                {restaurant?.name || `Restaurant ${id}`}
              </h1>
              <p style={{ margin: "4px 0", color: "#6B7280", fontSize: "13px" }}>
                {restaurant?.cuisine || "Menu"} • {restaurant?.city || ""} • ⭐{" "}
                {restaurant?.rating ?? "4.5"} • {restaurant?.open_hours || ""}
              </p>
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: 700,
                  color: restaurant?.is_open === false ? "#DC2626" : "#047857",
                }}
              >
                {restaurant?.is_open === false ? "Currently Closed" : "Open for Orders"}
              </span>
            </div>
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "13px",
                fontWeight: 600,
              }}
            >
              <input
                type="checkbox"
                checked={onlyVeg}
                onChange={(e) => setOnlyVeg(e.target.checked)}
              />
              Veg only
            </label>
          </div>

          {toast && (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "10px",
                flexWrap: "wrap",
                background: "#ECFDF5",
                color: "#065F46",
                padding: "10px 14px",
                borderRadius: "10px",
                marginBottom: "12px",
                fontWeight: 600,
              }}
            >
              <span>{toast}</span>
              <button
                onClick={() => navigate("/cart")}
                style={{
                  padding: "6px 12px",
                  borderRadius: "7px",
                  border: "none",
                  background: "#047857",
                  color: "#fff",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Open Cart
              </button>
            </div>
          )}

          {error && (
            <div
              style={{
                background: "#FEF2F2",
                color: "#991B1B",
                padding: "10px 14px",
                borderRadius: "10px",
                marginBottom: "12px",
                fontWeight: 600,
              }}
            >
              {error}
            </div>
          )}

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
              gap: "14px",
            }}
          >
            {visibleDishes.map((dish) => (
              <div
                key={dish.id}
                style={{
                  background: "#fff",
                  border: "1px solid #EDE9FE",
                  borderRadius: "14px",
                  padding: "14px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: "12px",
                }}
              >
                <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                  <img
                    src={pickDishImage(dish, restaurant || {})}
                    alt={dish.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = "/thali.png";
                    }}
                    style={{
                      width: "72px",
                      height: "72px",
                      objectFit: "cover",
                      borderRadius: "10px",
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: "8px",
                      }}
                    >
                      <strong style={{ color: "#140B38", fontSize: "14px" }}>
                        {dish.name}
                      </strong>
                      <span style={{ fontWeight: 800, color: "#4C1D95" }}>
                        ₹{dish.price}
                      </span>
                    </div>
                    <div style={{ fontSize: "11.5px", color: "#6B7280", marginTop: "4px" }}>
                      {dish.veg_type === "veg"
                        ? "Veg"
                        : dish.veg_type === "egg"
                        ? "Egg"
                        : "Non-Veg"}
                      {dish.jain_friendly ? " • Jain" : ""}
                      {dish.spice_level ? ` • Spice ${dish.spice_level}/5` : ""}
                      {dish.prep_minutes ? ` • ${dish.prep_minutes}m` : ""}
                    </div>
                    {Array.isArray(dish.allergens) && dish.allergens.length > 0 && (
                      <div style={{ fontSize: "11px", color: "#C2410C", marginTop: "3px" }}>
                        Allergens: {dish.allergens.join(", ")}
                      </div>
                    )}
                  </div>
                </div>

                <button
                  disabled={addingId === dish.id || restaurant?.is_open === false}
                  onClick={() => handleAddToCart(dish)}
                  style={{
                    padding: "10px 12px",
                    borderRadius: "9px",
                    border: "none",
                    background: "#5B21B6",
                    color: "#fff",
                    fontWeight: 700,
                    cursor: "pointer",
                    width: "100%",
                    opacity: addingId === dish.id ? 0.65 : 1,
                  }}
                >
                  {addingId === dish.id ? "Adding..." : "+ Add to Cart"}
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}