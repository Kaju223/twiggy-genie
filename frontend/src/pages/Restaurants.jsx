import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Home,
  MessageSquare,
  UtensilsCrossed,
  ShoppingCart,
  Package,
  User,
  LogOut,
  Search,
  Star,
  Clock,
} from "lucide-react";

const API_BASE =
  import.meta?.env?.VITE_API_BASE_URL || "http://[https://twiggy-genie-backend-024v.onrender.com](https://twiggy-genie-backend-024v.onrender.com)";

const ALL_FOOD_IMAGES = [
  "/biryani.png",
  "/thali.png",
  "/paneer.png",
  "/dosa.png",
  "/chole_bhature.png",
  "/pav_bhaji.png",
  "/samosa.png",
  "/chaat.png",
  "/chinese.png",
  "/fried_rice.png",
  "/healthy.png",
  "/pizza.png",
  "/seafood.png",
  "/desserts.png",
  "/lassi.png",
];

const SAMPLE_RESTAURANTS = [
  {
    id: 1,
    name: "Chaat Hub 1",
    rating: 4.5,
    etaMins: 20,
    cuisine: "Chaat, Street Food, North Indian",
    price: "From ₹150 for two",
    badge: "Pure Veg",
    badgeType: "veg",
    image: "/chaat.png",
  },
  {
    id: 2,
    name: "Biryani House",
    rating: 4.4,
    etaMins: 25,
    cuisine: "Veg Biryani, Kebabs, Curry",
    price: "From ₹220 for two",
    badge: "Veg options available",
    badgeType: "neutral",
    image: "/biryani.png",
  },
  {
    id: 3,
    name: "Udupi Express",
    rating: 4.6,
    etaMins: 15,
    cuisine: "South Indian, Dosas, Filter Coffee",
    price: "From ₹120 for two",
    badge: "Pure Veg",
    badgeType: "veg",
    image: "/dosa.png",
  },
  {
    id: 4,
    name: "Royal Thali Restaurant",
    rating: 4.3,
    etaMins: 30,
    cuisine: "North Indian Thali, Desserts",
    price: "From ₹250 for two",
    badge: "Pure Veg",
    badgeType: "veg",
    image: "/thali.png",
  },
  {
    id: 5,
    name: "Sree Ganesh Sweets",
    rating: 4.2,
    etaMins: 18,
    cuisine: "Sweets, Snacks, Chaat",
    price: "From ₹100 for two",
    badge: "Pure Veg",
    badgeType: "veg",
    image: "/desserts.png",
  },
  {
    id: 6,
    name: "Pure Green Cafe",
    rating: 4.5,
    etaMins: 22,
    cuisine: "Salads, Healthy Bowls, Juices",
    price: "From ₹180 for two",
    badge: "Pure Veg",
    badgeType: "veg",
    image: "/healthy.png",
  },
];

const FILTERS = [
  { id: "all", label: "All Nearby" },
  { id: "top", label: "⭐ 4.0+ Top Rated" },
  { id: "fast", label: "⚡ Under 25 mins" },
  { id: "veg", label: "🌱 Pure Veg Only" },
  { id: "safe", label: "🛡️ Allergen Checked" },
];

const hashString = (str = "") => {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
};

const pickRestaurantImage = (name = "", cuisine = "", index = 0, id = "") => {
  const n = String(name).toLowerCase();
  const c = String(cuisine).toLowerCase();
  const seed = hashString(`${id}-${name}-${cuisine}`) + index;

  if (n.includes("thali")) return "/thali.png";
  if (n.includes("paneer") || c.includes("mughlai")) return "/paneer.png";
  if (n.includes("chole") || n.includes("bhature") || n.includes("kulcha")) {
    return "/chole_bhature.png";
  }
  if (n.includes("pav") || n.includes("bhaji") || n.includes("vada pav")) {
    return "/pav_bhaji.png";
  }
  if (n.includes("samosa") || n.includes("kachori")) return "/samosa.png";
  if (n.includes("chaat") || n.includes("street") || c.includes("chaat")) {
    return "/chaat.png";
  }
  if (n.includes("dosa") || n.includes("udupi") || c.includes("south")) {
    return "/dosa.png";
  }
  if (n.includes("biryani") || c.includes("biryani")) return "/biryani.png";
  if (n.includes("fried rice") || n.includes("manchurian")) return "/fried_rice.png";
  if (n.includes("chinese") || n.includes("noodle") || c.includes("chinese")) {
    return seed % 2 === 0 ? "/chinese.png" : "/fried_rice.png";
  }
  if (n.includes("pizza") || c.includes("pizza") || c.includes("italian")) {
    return "/pizza.png";
  }
  if (n.includes("green") || n.includes("salad") || c.includes("healthy")) {
    return "/healthy.png";
  }
  if (
    n.includes("sea") ||
    n.includes("fish") ||
    n.includes("prawn") ||
    c.includes("seafood")
  ) {
    return "/seafood.png";
  }
  if (
    n.includes("sweet") ||
    n.includes("dessert") ||
    n.includes("bakery") ||
    c.includes("dessert")
  ) {
    return "/desserts.png";
  }
  if (
    n.includes("lassi") ||
    n.includes("juice") ||
    n.includes("cafe") ||
    c.includes("beverage")
  ) {
    return "/lassi.png";
  }
  if (c.includes("north")) {
    const northPool = ["/thali.png", "/paneer.png", "/chole_bhature.png"];
    return northPool[seed % northPool.length];
  }

  return ALL_FOOD_IMAGES[seed % ALL_FOOD_IMAGES.length];
};

const getInitialUser = () => {
  try {
    const saved = localStorage.getItem("twiggy_user_profile");
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        name: parsed.name || "User",
        address: parsed.address || "Address not set",
        diet: parsed.diet || "Pure Veg",
        allergens: Array.isArray(parsed.allergens) ? parsed.allergens : [],
        budget: parsed.budget || 500,
      };
    }
  } catch {}
  return {
    name: "User",
    address: "Address not set",
    diet: "Pure Veg",
    allergens: [],
    budget: 500,
  };
};

export default function Restaurants() {
  const navigate = useNavigate();
  const [user, setUser] = useState(getInitialUser);
  const [restaurants, setRestaurants] = useState(SAMPLE_RESTAURANTS);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [cartCount, setCartCount] = useState(2);

  useEffect(() => {
    const token =
      localStorage.getItem("token") || localStorage.getItem("access_token");
    if (token) {
      fetch(`${API_BASE}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data) {
            const fullAddress =
              data.address && data.city
                ? `${data.address}, ${data.city}`
                : data.address || data.location || data.city || "Address not set";
            const updatedUser = {
              name: data.name || data.full_name || "User",
              address: fullAddress,
              diet: data.diet || data.dietary_preference || "Pure Veg",
              allergens: Array.isArray(data.allergens) ? data.allergens : [],
              budget: data.budget_per_meal || data.budget || 500,
            };
            setUser(updatedUser);
            localStorage.setItem(
              "twiggy_user_profile",
              JSON.stringify(updatedUser)
            );
          }
        })
        .catch(() => {});

      fetch(`${API_BASE}/api/cart`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (Array.isArray(data?.items)) {
            setCartCount(data.items.length);
          }
        })
        .catch(() => {});
    }

    fetch(`${API_BASE}/api/restaurants`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const list = Array.isArray(data) ? data : data?.restaurants;
        if (Array.isArray(list) && list.length > 0) {
          const usedImages = new Set();
          setRestaurants(
            list.map((r, index) => {
              let img = pickRestaurantImage(r.name, r.cuisine, index, r.id);
              if (list.length <= ALL_FOOD_IMAGES.length && usedImages.has(img)) {
                const nextFree = ALL_FOOD_IMAGES.find(
                  (candidate) => !usedImages.has(candidate)
                );
                if (nextFree) img = nextFree;
              }
              usedImages.add(img);
              return {
                id: r.id,
                name: r.name,
                rating: Number(r.rating) || 4.5,
                etaMins: Number(r.eta_mins) || 20,
                cuisine: r.cuisine || "North Indian",
                price: `From ₹${r.price_for_two || 150} for two`,
                badge: r.is_veg ? "Pure Veg" : "Veg options available",
                badgeType: r.is_veg ? "veg" : "neutral",
                image: img,
              };
            })
          );
        }
      })
      .catch(() => {});
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("access_token");
    localStorage.removeItem("twiggy_user_profile");
    navigate("/");
  };

  const getInitials = (name) =>
    (name || "U")
      .split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

  const filtered = restaurants.filter((r) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      r.name.toLowerCase().includes(q) ||
      r.cuisine.toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (activeFilter === "top") return r.rating >= 4.0;
    if (activeFilter === "fast") return r.etaMins < 25;
    if (activeFilter === "veg") return r.badgeType === "veg";
    return true;
  });

  return (
    <div className="tg-shell" style={pageShell}>
      <style>{`
        @keyframes pulseDot {
          0%, 100% { box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.7); }
          50% { box-shadow: 0 0 0 7px rgba(34, 197, 94, 0); }
        }
        .tg-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 20px;
        }
        @media (max-width: 1024px) {
          .tg-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        @media (max-width: 768px) {
          .tg-shell {
            flex-direction: column !important;
          }
          .tg-sidebar {
            width: 100% !important;
            min-width: 0 !important;
            padding: 14px !important;
          }
          .tg-nav {
            flex-direction: row !important;
            overflow-x: auto !important;
            padding-bottom: 4px;
          }
          .tg-nav a, .tg-nav button {
            white-space: nowrap;
            flex-shrink: 0;
          }
          .tg-header, .tg-content {
            padding-left: 16px !important;
            padding-right: 16px !important;
          }
          .tg-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>

      <aside className="tg-sidebar" style={sidebar}>
        <div>
          <div style={brandBox}>
            <div style={logoIcon}>
              <svg width="22" height="22" viewBox="0 0 36 36" fill="none">
                <path
                  d="M11 5v9a3 3 0 0 1-3 3h-1v14H5V17H4a3 3 0 0 1-3-3V5h2v7h2V5h2v7h2V5h2Z"
                  fill="#FFFFFF"
                  transform="translate(4 0)"
                />
                <path
                  d="M25 5c3.3 0 6 3.1 6 7 0 2.9-1.5 5.4-3.7 6.4V31h-4.6V18.4C20.5 17.4 19 14.9 19 12c0-3.9 2.7-7 6-7Z"
                  fill="#E9D5FF"
                />
              </svg>
            </div>
            <div>
              <div
                style={{
                  fontSize: "17px",
                  fontWeight: 800,
                  color: "#FFFFFF",
                  lineHeight: 1.1,
                }}
              >
                Twiggy Genie
              </div>
              <div
                style={{
                  fontSize: "10.5px",
                  color: "#C4B5FD",
                  marginTop: "2px",
                }}
              >
                Order Smart. Live Happy.
              </div>
            </div>
          </div>

          <div style={mcpStatus}>
            <span style={greenDot} />
            <span>MCP Server: Connected</span>
          </div>

          <nav
            className="tg-nav"
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "6px",
              marginTop: "18px",
            }}
          >
            <Link to="/dashboard" style={navItem}>
              <Home size={17} />
              <span>Home</span>
            </Link>

            <Link to="/chat" style={navItem}>
              <MessageSquare size={17} />
              <span>Genie Chat</span>
              <span style={navTag}>AI Agent</span>
            </Link>

            <Link to="/restaurants" style={{ ...navItem, ...navItemActive }}>
              <UtensilsCrossed size={17} />
              <span>Restaurants</span>
              <span style={activeTag}>ACTIVE</span>
            </Link>

            <Link to="/cart" style={navItem}>
              <ShoppingCart size={17} />
              <span>My Cart</span>
              <span style={redBadge}>{cartCount}</span>
            </Link>

            <Link to="/orders" style={navItem}>
              <Package size={17} />
              <span>My Orders</span>
              <span style={purpleBadge}>1 Active</span>
            </Link>

            <Link to="/profile" style={navItem}>
              <User size={17} />
              <span>Profile &amp; Guardrails</span>
            </Link>

            <button
              onClick={handleLogout}
              style={{
                ...navItem,
                background: "transparent",
                border: "none",
                width: "100%",
                textAlign: "left",
                cursor: "pointer",
              }}
            >
              <LogOut size={17} />
              <span>Logout</span>
            </button>
          </nav>
        </div>

        <div style={sidebarFooter}>
          <div style={avatarCircle}>{getInitials(user.name)}</div>
          <div style={{ overflow: "hidden" }}>
            <div
              style={{
                fontSize: "13px",
                fontWeight: 700,
                color: "#FFFFFF",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {user.name}
            </div>
            <div
              style={{
                fontSize: "11px",
                color: "#A78BFA",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {user.address}
            </div>
          </div>
        </div>
      </aside>

      <main style={mainArea}>
        <header className="tg-header" style={topHeader}>
          <div>
            <h1
              style={{
                fontSize: "21px",
                fontWeight: 800,
                margin: 0,
                color: "#140B38",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              Browse Restaurants <UtensilsCrossed size={19} color="#6D28D9" />
            </h1>
            <p style={{ fontSize: "12.5px", color: "#6B7280", margin: "2px 0 0" }}>
              Safe dining curated according to your guardrails
            </p>
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "8px",
              justifyContent: "flex-end",
            }}
          >
            <span
              style={{
                ...guardPill,
                background: "#ECFDF5",
                color: "#047857",
                borderColor: "#A7F3D0",
              }}
            >
              🌱 {user.diet}
            </span>
            {user.allergens.map((alg) => (
              <span
                key={alg}
                style={{
                  ...guardPill,
                  background: "#FFF7ED",
                  color: "#C2410C",
                  borderColor: "#FED7AA",
                }}
              >
                🚫 {alg}-Free
              </span>
            ))}
            <span
              style={{
                ...guardPill,
                background: "#F5F3FF",
                color: "#5B21B6",
                borderColor: "#DDD6FE",
              }}
            >
              💰 Budget: ₹{user.budget}/meal
            </span>
          </div>
        </header>

        <div className="tg-content" style={contentPadding}>
          <div style={controlsRow}>
            <div style={searchBox}>
              <Search size={16} color="#9CA3AF" />
              <input
                type="text"
                placeholder="Search restaurant or cuisine..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={searchInput}
              />
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              {FILTERS.map((f) => {
                const active = activeFilter === f.id;
                return (
                  <button
                    key={f.id}
                    onClick={() => setActiveFilter(f.id)}
                    style={{
                      padding: "7px 13px",
                      borderRadius: "999px",
                      fontSize: "12px",
                      fontWeight: 700,
                      cursor: "pointer",
                      border: active
                        ? "1.5px solid #6D28D9"
                        : "1px solid #E5E7EB",
                      background: active ? "#EDE9FE" : "#FFFFFF",
                      color: active ? "#5B21B6" : "#374151",
                    }}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="tg-grid">
            {filtered.map((r) => (
              <div key={r.id} style={card}>
                <div style={imgWrap}>
                  <img
                    src={r.image}
                    alt={r.name}
                    style={cardImg}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = "/thali.png";
                    }}
                  />
                  <span style={ratingPill}>
                    <Star size={12} fill="#F59E0B" color="#F59E0B" /> {r.rating}
                  </span>
                </div>

                <div style={cardBody}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "8px",
                    }}
                  >
                    <div
                      style={{
                        fontSize: "15.5px",
                        fontWeight: 800,
                        color: "#140B38",
                      }}
                    >
                      {r.name}
                    </div>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        fontSize: "12px",
                        color: "#6B7280",
                        whiteSpace: "nowrap",
                      }}
                    >
                      <Clock size={12} /> {r.etaMins} mins
                    </span>
                  </div>

                  <div style={{ fontSize: "12px", color: "#6B7280", margin: "4px 0 8px" }}>
                    {r.cuisine}
                  </div>

                  <div style={{ marginBottom: "12px" }}>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        fontSize: "11px",
                        fontWeight: 700,
                        padding: "3px 10px",
                        borderRadius: "999px",
                        background: r.badgeType === "veg" ? "#ECFDF5" : "#F3F4F6",
                        color: r.badgeType === "veg" ? "#047857" : "#4B5563",
                      }}
                    >
                      {r.badgeType === "veg" ? "🌱 " : ""}
                      {r.badge}
                    </span>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      paddingTop: "8px",
                      borderTop: "1px solid #F3F4F6",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "12.5px",
                        fontWeight: 700,
                        color: "#140B38",
                      }}
                    >
                      {r.price}
                    </span>
                    <button
                      onClick={() => navigate(`/restaurant/${r.id}`)}
                      style={primaryBtn}
                    >
                      View Menu
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {filtered.length === 0 && (
            <div style={emptyBox}>
              No restaurants matched your filter. Try selecting &quot;All Nearby&quot;!
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

const pageShell = {
  display: "flex",
  minHeight: "100vh",
  width: "100%",
  overflowX: "hidden",
  background: "#F5F3FF",
  fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
  color: "#140B38",
};

const sidebar = {
  width: "240px",
  minWidth: "240px",
  background: "linear-gradient(180deg, #1E1348 0%, #2D1B69 100%)",
  color: "#FFFFFF",
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
  padding: "20px 14px",
  boxSizing: "border-box",
};

const brandBox = {
  display: "flex",
  alignItems: "center",
  gap: "10px",
  padding: "0 6px 14px",
};

const logoIcon = {
  width: "36px",
  height: "36px",
  borderRadius: "10px",
  background: "linear-gradient(135deg, #7C3AED 0%, #5B21B6 100%)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};

const mcpStatus = {
  display: "flex",
  alignItems: "center",
  gap: "8px",
  background: "rgba(255,255,255,0.08)",
  border: "1px solid rgba(255,255,255,0.12)",
  borderRadius: "10px",
  padding: "8px 12px",
  fontSize: "11.5px",
  color: "#E9D5FF",
  fontWeight: 600,
};

const greenDot = {
  width: "8px",
  height: "8px",
  borderRadius: "50%",
  background: "#22C55E",
  animation: "pulseDot 2s infinite",
};

const navItem = {
  display: "flex",
  alignItems: "center",
  gap: "10px",
  padding: "10px 12px",
  borderRadius: "10px",
  color: "#DDD6FE",
  textDecoration: "none",
  fontSize: "13px",
  fontWeight: 600,
};

const navItemActive = {
  background: "linear-gradient(90deg, #6D28D9 0%, #7C3AED 100%)",
  color: "#FFFFFF",
  boxShadow: "0 6px 16px rgba(109, 40, 217, 0.35)",
};

const navTag = {
  marginLeft: "auto",
  fontSize: "9.5px",
  fontWeight: 700,
  background: "rgba(167, 139, 250, 0.25)",
  color: "#E9D5FF",
  padding: "2px 7px",
  borderRadius: "999px",
};

const activeTag = {
  marginLeft: "auto",
  fontSize: "9.5px",
  fontWeight: 800,
  background: "rgba(255,255,255,0.22)",
  color: "#FFFFFF",
  padding: "2px 8px",
  borderRadius: "999px",
};

const redBadge = {
  marginLeft: "auto",
  fontSize: "10.5px",
  fontWeight: 700,
  background: "#EF4444",
  color: "#FFFFFF",
  padding: "1px 7px",
  borderRadius: "999px",
};

const purpleBadge = {
  marginLeft: "auto",
  fontSize: "9.5px",
  fontWeight: 700,
  background: "#4C1D95",
  color: "#DDD6FE",
  padding: "2px 7px",
  borderRadius: "999px",
};

const sidebarFooter = {
  display: "flex",
  alignItems: "center",
  gap: "10px",
  padding: "12px 8px 0",
  borderTop: "1px solid rgba(255,255,255,0.12)",
};

const avatarCircle = {
  width: "34px",
  height: "34px",
  borderRadius: "50%",
  background: "#EDE9FE",
  color: "#4C1D95",
  fontSize: "12px",
  fontWeight: 800,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
};

const mainArea = {
  flex: 1,
  display: "flex",
  flexDirection: "column",
  minWidth: 0,
};

const topHeader = {
  background: "#FFFFFF",
  padding: "16px 28px",
  borderBottom: "1px solid #EDE9FE",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "16px",
  flexWrap: "wrap",
};

const guardPill = {
  display: "inline-flex",
  alignItems: "center",
  gap: "5px",
  padding: "5px 11px",
  borderRadius: "999px",
  fontSize: "11.5px",
  fontWeight: 700,
  border: "1px solid",
};

const contentPadding = {
  padding: "22px 28px 36px",
  display: "flex",
  flexDirection: "column",
  gap: "20px",
};

const controlsRow = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "14px",
  flexWrap: "wrap",
};

const searchBox = {
  display: "flex",
  alignItems: "center",
  gap: "10px",
  background: "#FFFFFF",
  border: "1px solid #E5E7EB",
  borderRadius: "10px",
  padding: "9px 14px",
  minWidth: "260px",
  flex: "1 1 280px",
  maxWidth: "460px",
};

const searchInput = {
  flex: 1,
  border: "none",
  outline: "none",
  fontSize: "13px",
  color: "#140B38",
  background: "transparent",
};

const card = {
  background: "#FFFFFF",
  borderRadius: "18px",
  border: "1px solid #EDE9FE",
  overflow: "hidden",
  boxShadow: "0 8px 24px rgba(76, 29, 149, 0.05)",
  display: "flex",
  flexDirection: "column",
};

const imgWrap = {
  position: "relative",
  height: "155px",
  background: "#EDE9FE",
};

const cardImg = {
  width: "100%",
  height: "100%",
  objectFit: "cover",
};

const ratingPill = {
  position: "absolute",
  top: "10px",
  right: "10px",
  display: "inline-flex",
  alignItems: "center",
  gap: "4px",
  background: "#FFFFFF",
  color: "#140B38",
  fontSize: "12px",
  fontWeight: 800,
  padding: "3px 9px",
  borderRadius: "999px",
  boxShadow: "0 4px 10px rgba(0,0,0,0.12)",
};

const cardBody = {
  padding: "14px 16px 16px",
  display: "flex",
  flexDirection: "column",
  flex: 1,
};

const primaryBtn = {
  background: "linear-gradient(90deg, #5B21B6 0%, #7C3AED 100%)",
  color: "#FFFFFF",
  border: "none",
  borderRadius: "8px",
  padding: "7px 14px",
  fontSize: "12px",
  fontWeight: 700,
  cursor: "pointer",
};

const emptyBox = {
  background: "#FFFFFF",
  border: "1px dashed #DDD6FE",
  borderRadius: "16px",
  padding: "32px",
  textAlign: "center",
  color: "#6B7280",
  fontSize: "13.5px",
};