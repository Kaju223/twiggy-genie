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
  Send,
  Star,
  Clock,
  Check,
  ArrowRight,
} from "lucide-react";

const API_BASE = "http://[https://twiggy-genie-backend-024v.onrender.com](https://twiggy-genie-backend-024v.onrender.com)";

const SAMPLE_RESTAURANTS = [
  {
    id: 1,
    name: "Chaat Hub 1",
    rating: 4.5,
    eta: "20 mins",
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
    eta: "25 mins",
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
    eta: "15 mins",
    cuisine: "South Indian, Dosas, Filter Coffee",
    price: "From ₹120 for two",
    badge: "Pure Veg",
    badgeType: "veg",
    image: "/dosa.png",
  },
];

const ORDER_STEPS = [
  "PLACED",
  "ACCEPTED",
  "PREPARING",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

const HERO_DOODLES = [
  { icon: "🍜", top: "14%", left: "58%", size: "22px", dur: "4.8s", delay: "0s" },
  { icon: "🥟", top: "10%", left: "70%", size: "18px", dur: "5.2s", delay: "0.4s" },
  { icon: "🍟", bottom: "14%", left: "62%", size: "20px", dur: "4.5s", delay: "0.8s" },
  { icon: "💜", top: "18%", left: "64%", size: "16px", dur: "2.4s", delay: "0.2s", isHeart: true },
  { icon: "💜", top: "12%", right: "6%", size: "18px", dur: "2.6s", delay: "0.6s", isHeart: true },
  { icon: "✦", top: "30%", left: "56%", size: "16px", dur: "2.2s", delay: "0.3s", isSparkle: true },
  { icon: "✦", bottom: "20%", right: "4%", size: "15px", dur: "2.5s", delay: "0.7s", isSparkle: true },
];

const formatAddress = (addr = "") =>
  String(addr)
    .split(",")
    .map((part) =>
      part
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => (w.toUpperCase() === w && w.length <= 3 ? w : w[0].toUpperCase() + w.slice(1).toLowerCase()))
        .join(" ")
    )
    .filter(Boolean)
    .join(", ");

const pickRestaurantImage = (name = "", cuisine = "", index = 0) => {
  const n = name.toLowerCase();
  const c = cuisine.toLowerCase();
  if (c.includes("chinese") || n.includes("royal point") || n.includes("noodle") || n.includes("wok")) {
    return "/chinese.png";
  }
  if (c.includes("healthy") || n.includes("salad") || n.includes("bowl")) {
    return "/healthy.png";
  }
  if (n.includes("chaat") || n.includes("street") || c.includes("street")) return "/chaat.png";
  if (n.includes("dosa") || n.includes("udupi") || c.includes("south")) return "/dosa.png";
  if (n.includes("biryani") || c.includes("biryani")) return "/biryani.png";
  if (n.includes("pizza") || c.includes("pizza")) return "/pizza.png";
  const fallbacks = ["/chaat.png", "/dosa.png", "/biryani.png", "/chinese.png", "/pizza.png"];
  return fallbacks[index % fallbacks.length];
};

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
};

const getInitialUser = () => {
  try {
    const saved = localStorage.getItem("twiggy_user_profile");
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        name: parsed.name || "User",
        address: formatAddress(parsed.address || "Address not set"),
        diet: parsed.diet || "Pure Veg",
        allergens: Array.isArray(parsed.allergens) ? parsed.allergens : [],
        budget: parsed.budget || parsed.default_budget || 500,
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

export default function Dashboard() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [user, setUser] = useState(getInitialUser);
  const [restaurants, setRestaurants] = useState(SAMPLE_RESTAURANTS);
  const [cartItems, setCartItems] = useState([]);
  const [activeOrder, setActiveOrder] = useState(null);
  const [activeCount, setActiveCount] = useState(0);

  useEffect(() => {
    const token = localStorage.getItem("token") || localStorage.getItem("access_token");
    if (token) {
      const headers = { Authorization: `Bearer ${token}` };

      fetch(`${API_BASE}/api/profile`, { headers })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data) {
            const rawAddress =
              data.address && data.city
                ? `${data.address}, ${data.city}`
                : data.address || data.location || data.city || "Address not set";
            const updatedUser = {
              name: data.name || data.full_name || "User",
              address: formatAddress(rawAddress),
              diet: data.diet || data.dietary_preference || "Pure Veg",
              allergens: Array.isArray(data.allergens) ? data.allergens : [],
              budget: data.default_budget || data.budget_per_meal || data.budget || 500,
            };
            setUser(updatedUser);
            localStorage.setItem("twiggy_user_profile", JSON.stringify(updatedUser));
          }
        })
        .catch(() => {});

      fetch(`${API_BASE}/api/cart`, { headers })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (Array.isArray(data?.items)) {
            setCartItems(
              data.items.map((item, idx) => ({
                id: item.dish_id || item.id || idx,
                name: item.dish_name || item.name || "Dish",
                qty: item.qty || 1,
                price: Number(item.unit_price ?? item.price ?? 0),
              }))
            );
          } else {
            setCartItems([]);
          }
        })
        .catch(() => {});

      fetch(`${API_BASE}/api/orders`, { headers })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          const list = Array.isArray(data?.orders) ? data.orders : Array.isArray(data) ? data : [];
          const activeList = list.filter(
            (o) => !o.cancelled && o.status !== "CANCELLED" && o.status !== "DELIVERED"
          );
          setActiveCount(activeList.length);
          const latest = activeList[0] || list[0] || null;
          if (latest) {
            const itemsText = Array.isArray(latest.items)
              ? latest.items
                  .map((i) => `${i.qty || 1}x ${i.dish_name || i.name || "Item"}`)
                  .join(", ")
              : "Order items";
            setActiveOrder({
              id: latest.order_id || latest.id,
              restaurant: latest.restaurant || latest.restaurant_id || "Restaurant",
              status: ORDER_STEPS.includes(String(latest.status || "").toUpperCase())
                ? String(latest.status).toUpperCase()
                : "PLACED",
              eta: latest.status === "DELIVERED" ? "Delivered" : "~20 mins",
              itemsText,
              total: Number(latest.total_amount ?? latest.total ?? 0),
            });
          } else {
            setActiveOrder(null);
          }
        })
        .catch(() => {});
    }

    fetch(`${API_BASE}/api/restaurants`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setRestaurants(
            data.slice(0, 3).map((r, index) => ({
              id: r.id,
              name: r.name,
              rating: r.rating || 4.5,
              eta: `${r.eta_minutes || r.eta_mins || 20} mins`,
              cuisine: r.cuisine || "North Indian",
              price: `From ₹${r.price_for_two || 150} for two`,
              badge: r.is_veg ? "Pure Veg" : "Veg options available",
              badgeType: r.is_veg ? "veg" : "neutral",
              image: pickRestaurantImage(r.name, r.cuisine, index),
            }))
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

  const handleGenieSubmit = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    navigate("/chat", { state: { initialPrompt: query.trim() } });
  };

  const getInitials = (name) =>
    (name || "U")
      .split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

  const currentStepIndex = activeOrder ? Math.max(0, ORDER_STEPS.indexOf(activeOrder.status)) : 0;
  const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.qty, 0);
  const deliveryFee = cartItems.length > 0 ? 35 : 0;
  const total = subtotal + deliveryFee;

  return (
    <div style={pageShell}>
      <style>{`
        @keyframes floatY {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-9px); }
        }
        @keyframes zoomScooter {
          0%, 100% { transform: translateX(0px) rotate(0deg); }
          50% { transform: translateX(6px) rotate(-2deg); }
        }
        @keyframes gentleSway {
          0%, 100% { transform: rotate(-3deg) translateY(0px); }
          50% { transform: rotate(3deg) translateY(-4px); }
        }
        @keyframes pulseHeart {
          0%, 100% { transform: scale(1) rotate(-8deg); opacity: 0.72; }
          50% { transform: scale(1.22) rotate(8deg); opacity: 1; }
        }
        @keyframes twinkle {
          0%, 100% { opacity: 0.25; transform: scale(0.85); }
          50% { opacity: 1; transform: scale(1.2); }
        }
        @keyframes pulseDot {
          0%, 100% { box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.7); }
          50% { box-shadow: 0 0 0 7px rgba(34, 197, 94, 0); }
        }
      `}</style>

      <aside style={sidebar}>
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
              <div style={{ fontSize: "17px", fontWeight: 800, color: "#FFFFFF", lineHeight: 1.1 }}>
                Twiggy Genie
              </div>
              <div style={{ fontSize: "10.5px", color: "#C4B5FD", marginTop: "2px" }}>
                Order Smart. Live Happy.
              </div>
            </div>
          </div>

          <div style={mcpStatus}>
            <span style={greenDot} />
            <span>MCP Server: Connected</span>
          </div>

          <nav style={{ display: "flex", flexDirection: "column", gap: "6px", marginTop: "18px" }}>
            <Link to="/dashboard" style={{ ...navItem, ...navItemActive }}>
              <Home size={17} />
              <span>Home</span>
            </Link>

            <Link to="/chat" style={navItem}>
              <MessageSquare size={17} />
              <span>Genie Chat</span>
              <span style={navTag}>AI Agent</span>
            </Link>

            <Link to="/restaurants" style={navItem}>
              <UtensilsCrossed size={17} />
              <span>Restaurants</span>
            </Link>

            <Link to="/cart" style={navItem}>
              <ShoppingCart size={17} />
              <span>My Cart</span>
              <span style={redBadge}>{cartItems.length}</span>
            </Link>

            <Link to="/orders" style={navItem}>
              <Package size={17} />
              <span>My Orders</span>
              <span style={purpleBadge}>{activeCount} Active</span>
            </Link>

            <Link to="/profile" style={navItem}>
              <User size={17} />
              <span>Profile &amp; Guardrails</span>
            </Link>

            <button
              onClick={handleLogout}
              style={{ ...navItem, background: "transparent", border: "none", width: "100%", textAlign: "left", cursor: "pointer" }}
            >
              <LogOut size={17} />
              <span>Logout</span>
            </button>
          </nav>
        </div>

        <div style={sidebarFooter}>
          <div style={avatarCircle}>{getInitials(user.name)}</div>
          <div style={{ overflow: "hidden" }}>
            <div style={{ fontSize: "13px", fontWeight: 700, color: "#FFFFFF", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {user.name}
            </div>
            <div style={{ fontSize: "11px", color: "#A78BFA", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {user.address}
            </div>
          </div>
        </div>
      </aside>

      <main style={mainArea}>
        <header style={topHeader}>
          <div>
            <h1 style={{ fontSize: "22px", fontWeight: 800, margin: 0, color: "#140B38" }}>
              {getGreeting()}, {user.name.split(" ")[0]}! 👋
            </h1>
            <p style={{ fontSize: "12.5px", color: "#6B7280", margin: "3px 0 0" }}>
              {user.address} • Safe ordering guardrails active
            </p>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", justifyContent: "flex-end" }}>
            <span style={{ ...guardPill, background: "#ECFDF5", color: "#047857", borderColor: "#A7F3D0" }}>
              🌱 {user.diet}
            </span>
            {user.allergens.map((alg) => (
              <span key={alg} style={{ ...guardPill, background: "#FFF7ED", color: "#C2410C", borderColor: "#FED7AA" }}>
                🚫 {alg}-Free
              </span>
            ))}
            <span style={{ ...guardPill, background: "#F5F3FF", color: "#5B21B6", borderColor: "#DDD6FE" }}>
              💰 Budget: ₹{user.budget}/meal
            </span>
          </div>
        </header>

        <div style={contentPadding}>
          <section style={heroBanner}>
            {HERO_DOODLES.map((d, idx) => (
              <span
                key={idx}
                style={{
                  position: "absolute",
                  top: d.top,
                  bottom: d.bottom,
                  left: d.left,
                  right: d.right,
                  fontSize: d.size,
                  color: d.isSparkle ? "#9333EA" : undefined,
                  opacity: d.isHeart || d.isSparkle ? 0.85 : 0.78,
                  zIndex: 1,
                  pointerEvents: "none",
                  animation: `${
                    d.isHeart ? "pulseHeart" : d.isSparkle ? "twinkle" : "floatY"
                  } ${d.dur} ease-in-out infinite ${d.delay}`,
                }}
              >
                {d.icon}
              </span>
            ))}

            <div style={{ flex: 1, maxWidth: "560px", zIndex: 2 }}>
              <h2 style={{ fontSize: "28px", fontWeight: 800, margin: "0 0 6px", color: "#1E1B4B", letterSpacing: "-0.02em" }}>
                What would you like to eat today?
              </h2>
              <p style={{ fontSize: "13.5px", color: "#5B21B6", margin: "0 0 18px" }}>
                Craving something delicious? Let&apos;s ask Twiggy Genie!
              </p>

              <form onSubmit={handleGenieSubmit} style={searchForm}>
                <Search size={17} color="#7C3AED" style={{ marginLeft: "14px", flexShrink: 0 }} />
                <input
                  type="text"
                  placeholder="Ask Twiggy Genie... (e.g. Spicy paneer under ₹300, no peanuts)"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  style={searchInput}
                />
                <button type="submit" style={searchSendBtn} title="Ask Genie">
                  <Send size={15} />
                </button>
              </form>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "12px" }}>
                <button
                  onClick={() => navigate("/chat", { state: { initialPrompt: "Pure veg thali under ₹300" } })}
                  style={promptChip}
                >
                  🔍 Pure veg thali under ₹300
                </button>
                <button onClick={() => navigate("/restaurants")} style={promptChip}>
                  🍽️ View Restaurants
                </button>
                <button onClick={() => navigate("/orders")} style={promptChip}>
                  📦 Track my order
                </button>
              </div>
            </div>

            <div style={heroRight}>
              <div style={heroGlow} />
              <span style={{ position: "absolute", top: "4px", left: "-6px", fontSize: "20px", zIndex: 4, animation: "pulseHeart 2.2s ease-in-out infinite" }}>
                💜
              </span>
              <span style={{ position: "absolute", top: "-6px", left: "180px", fontSize: "16px", zIndex: 4, animation: "pulseHeart 2.5s ease-in-out infinite 0.4s" }}>
                💜
              </span>
              <span style={{ position: "absolute", bottom: "26px", left: "6px", fontSize: "17px", color: "#9333EA", zIndex: 4, animation: "pulseHeart 2.4s ease-in-out infinite 0.8s" }}>
                ♡
              </span>
              <img
                src="/robopad.png"
                alt="Twiggy Genie"
                style={{
                  width: "265px",
                  height: "auto",
                  objectFit: "contain",
                  zIndex: 2,
                  marginRight: "-18px",
                  marginBottom: "-24px",
                  animation: "floatY 3s ease-in-out infinite",
                  filter: "drop-shadow(0 14px 22px rgba(91, 33, 182, 0.22))",
                }}
              />
              <div style={{ textAlign: "center", zIndex: 2 }}>
                <div style={{ fontSize: "23px", fontWeight: 800, color: "#5B21B6", fontStyle: "italic", marginBottom: "4px" }}>
                  Bon Appétit!
                </div>
                <img
                  src="/pizza.png"
                  alt="Pizza"
                  style={{
                    width: "165px",
                    height: "auto",
                    objectFit: "contain",
                    animation: "floatY 3.6s ease-in-out infinite 0.3s",
                    filter: "drop-shadow(0 12px 18px rgba(76, 29, 149, 0.2))",
                  }}
                />
              </div>
            </div>
          </section>

          <div style={lowerGrid}>
            <section style={{ ...card, position: "relative" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <div style={iconTile}>
                    <UtensilsCrossed size={18} color="#5B21B6" />
                  </div>
                  <div>
                    <h3 style={{ fontSize: "16px", fontWeight: 800, margin: 0, color: "#140B38" }}>
                      Recommended Safe Restaurants
                    </h3>
                    <p style={{ fontSize: "12px", color: "#6B7280", margin: "1px 0 0" }}>
                      Matching your preferences
                    </p>
                  </div>
                </div>
                <img
                  src="/robos.png"
                  alt="Safe Food Genie"
                  style={{
                    width: "96px",
                    height: "96px",
                    objectFit: "contain",
                    animation: "gentleSway 3.5s ease-in-out infinite",
                    filter: "drop-shadow(0 8px 12px rgba(76, 29, 149, 0.14))",
                  }}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                {restaurants.map((r) => (
                  <div key={r.id} style={restaurantRow}>
                    <div style={foodThumb}>
                      <img
                        src={r.image}
                        alt={r.name}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = "/chaat.png";
                        }}
                        style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "12px" }}
                      />
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
                        <div style={{ fontSize: "14.5px", fontWeight: 800, color: "#140B38" }}>{r.name}</div>
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: 700,
                            padding: "3px 9px",
                            borderRadius: "999px",
                            background: r.badgeType === "veg" ? "#ECFDF5" : "#F3F4F6",
                            color: r.badgeType === "veg" ? "#047857" : "#4B5563",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {r.badgeType === "veg" ? "🌱 " : ""}
                          {r.badge}
                        </span>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: "#4B5563", margin: "3px 0" }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "3px", fontWeight: 700, color: "#D97706" }}>
                          <Star size={12} fill="#F59E0B" color="#F59E0B" /> {r.rating}
                        </span>
                        <span>•</span>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "3px" }}>
                          <Clock size={12} /> {r.eta}
                        </span>
                      </div>

                      <div style={{ fontSize: "11.5px", color: "#6B7280", marginBottom: "6px" }}>{r.cuisine}</div>

                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <span style={{ fontSize: "12px", fontWeight: 700, color: "#1E1B4B" }}>{r.price}</span>
                        <button onClick={() => navigate(`/restaurant/${r.id}`)} style={primarySmallBtn}>
                          View Menu
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              <section style={card}>
                {activeOrder ? (
                  <>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <div style={iconTile}>
                          <Package size={18} color="#5B21B6" />
                        </div>
                        <div>
                          <div style={{ fontSize: "14.5px", fontWeight: 800, color: "#140B38" }}>
                            Order #{activeOrder.id} • {activeOrder.restaurant}
                          </div>
                          <div style={{ fontSize: "12px", color: "#6B7280" }}>
                            Status: {activeOrder.status} • ETA: {activeOrder.eta}
                          </div>
                        </div>
                      </div>
                      <img
                        src="/robob.png"
                        alt="Delivery Scooter Genie"
                        style={{
                          width: "105px",
                          height: "105px",
                          objectFit: "contain",
                          animation: "zoomScooter 2.2s ease-in-out infinite",
                          filter: "drop-shadow(0 8px 12px rgba(76, 29, 149, 0.16))",
                        }}
                      />
                    </div>

                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", position: "relative", margin: "14px 0 20px" }}>
                      <div style={{ position: "absolute", top: "10px", left: "10%", right: "10%", height: "3px", background: "#E5E7EB", zIndex: 1 }} />
                      <div
                        style={{
                          position: "absolute",
                          top: "10px",
                          left: "10%",
                          width: `${(currentStepIndex / (ORDER_STEPS.length - 1)) * 80}%`,
                          height: "3px",
                          background: "#6D28D9",
                          zIndex: 1,
                        }}
                      />
                      {ORDER_STEPS.map((step, idx) => {
                        const done = idx <= currentStepIndex;
                        return (
                          <div key={step} style={{ display: "flex", flexDirection: "column", alignItems: "center", zIndex: 2, width: "20%" }}>
                            <div
                              style={{
                                width: "22px",
                                height: "22px",
                                borderRadius: "50%",
                                background: done ? "#6D28D9" : "#FFFFFF",
                                border: done ? "2px solid #6D28D9" : "2px solid #D1D5DB",
                                color: "#FFFFFF",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: "11px",
                                fontWeight: 700,
                              }}
                            >
                              {done ? <Check size={12} /> : ""}
                            </div>
                            <span style={{ fontSize: "8.5px", fontWeight: done ? 700 : 500, color: done ? "#4C1D95" : "#9CA3AF", marginTop: "6px", textAlign: "center" }}>
                              {step}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div style={{ fontSize: "12.5px", color: "#374151", fontWeight: 600, marginBottom: "14px" }}>
                      {activeOrder.itemsText} • Total: ₹{activeOrder.total}
                    </div>

                    <div style={{ display: "flex", gap: "10px" }}>
                      <button
                        onClick={() => navigate("/chat", { state: { initialPrompt: `Track order ${activeOrder.id}` } })}
                        style={outlineBtn}
                      >
                        Track in Chat
                      </button>
                      <button onClick={() => navigate("/orders")} style={{ ...outlineBtn, color: "#DC2626", borderColor: "#FECACA", background: "#FEF2F2" }}>
                        View Orders
                      </button>
                    </div>
                  </>
                ) : (
                  <div style={{ textAlign: "center", padding: "18px 8px", color: "#6B7280", fontSize: "13px" }}>
                    <div style={{ fontSize: "15px", fontWeight: 800, color: "#140B38", marginBottom: "6px" }}>
                      No orders yet
                    </div>
                    Ask Twiggy Genie to place your first safe order!
                  </div>
                )}
              </section>

              <section style={card}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px" }}>
                  <ShoppingCart size={18} color="#4C1D95" />
                  <h3 style={{ fontSize: "15.5px", fontWeight: 800, margin: 0, color: "#140B38" }}>
                    Cart Summary ({cartItems.length} Items)
                  </h3>
                </div>

                {cartItems.length === 0 ? (
                  <div style={{ fontSize: "13px", color: "#6B7280", padding: "10px 0 14px" }}>
                    Your cart is empty. Add dishes from Restaurants or Genie Chat!
                  </div>
                ) : (
                  <>
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "13px", color: "#374151", paddingBottom: "12px", borderBottom: "1px dashed #E5E7EB" }}>
                      {cartItems.map((item) => (
                        <div key={item.id} style={{ display: "flex", justifyContent: "space-between" }}>
                          <span>
                            {item.name} • {item.qty}x
                          </span>
                          <span style={{ fontWeight: 700 }}>₹{item.price * item.qty}</span>
                        </div>
                      ))}
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "12.5px", color: "#6B7280", padding: "12px 0" }}>
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span>Subtotal</span>
                        <span>₹{subtotal}</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span>Delivery Fee</span>
                        <span>₹{deliveryFee}</span>
                      </div>
                    </div>
                  </>
                )}

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: "10px", borderTop: "1px solid #EDE9FE" }}>
                  <div>
                    <div style={{ fontSize: "11px", color: "#6B7280", fontWeight: 600 }}>Total</div>
                    <div style={{ fontSize: "18px", fontWeight: 800, color: "#140B38" }}>₹{total}</div>
                  </div>
                  <button onClick={() => navigate("/cart")} style={proceedBtn}>
                    Proceed to Preview <ArrowRight size={15} />
                  </button>
                </div>
              </section>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

const pageShell = {
  display: "flex",
  minHeight: "100vh",
  width: "100%",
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
  gap: "22px",
};

const heroBanner = {
  position: "relative",
  background: "linear-gradient(120deg, #F5F0FF 0%, #EAE1FF 60%, #E0D2FF 100%)",
  borderRadius: "22px",
  padding: "26px 32px",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "24px",
  border: "1px solid #DDD6FE",
  boxShadow: "0 12px 30px rgba(76, 29, 149, 0.08)",
  overflow: "hidden",
};

const heroRight = {
  position: "relative",
  display: "flex",
  alignItems: "center",
  gap: "6px",
  flexShrink: 0,
};

const heroGlow = {
  position: "absolute",
  width: "210px",
  height: "210px",
  borderRadius: "50%",
  background: "radial-gradient(circle, rgba(167,139,250,0.45) 0%, rgba(196,181,253,0) 70%)",
  left: "0px",
  top: "0px",
  zIndex: 1,
};

const searchForm = {
  display: "flex",
  alignItems: "center",
  background: "#FFFFFF",
  borderRadius: "12px",
  border: "1px solid #DDD6FE",
  padding: "4px",
  boxShadow: "0 6px 18px rgba(76, 29, 149, 0.06)",
};

const searchInput = {
  flex: 1,
  border: "none",
  outline: "none",
  padding: "10px 12px",
  fontSize: "13px",
  color: "#140B38",
  background: "transparent",
};

const searchSendBtn = {
  width: "36px",
  height: "36px",
  borderRadius: "9px",
  border: "none",
  background: "linear-gradient(135deg, #5B21B6 0%, #7C3AED 100%)",
  color: "#FFFFFF",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
  flexShrink: 0,
};

const promptChip = {
  background: "rgba(255,255,255,0.75)",
  border: "1px solid #DDD6FE",
  borderRadius: "999px",
  padding: "5px 12px",
  fontSize: "11.5px",
  fontWeight: 600,
  color: "#4C1D95",
  cursor: "pointer",
};

const lowerGrid = {
  display: "grid",
  gridTemplateColumns: "1.15fr 1fr",
  gap: "20px",
  alignItems: "start",
};

const card = {
  background: "#FFFFFF",
  borderRadius: "20px",
  padding: "20px",
  border: "1px solid #EDE9FE",
  boxShadow: "0 8px 24px rgba(76, 29, 149, 0.05)",
};

const iconTile = {
  width: "36px",
  height: "36px",
  borderRadius: "10px",
  background: "#F5F3FF",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};

const restaurantRow = {
  display: "flex",
  gap: "14px",
  padding: "12px",
  borderRadius: "14px",
  border: "1px solid #F3F4F6",
  background: "#FAFAFF",
  alignItems: "center",
};

const foodThumb = {
  width: "104px",
  height: "104px",
  borderRadius: "12px",
  background: "#EDE9FE",
  overflow: "hidden",
  flexShrink: 0,
};

const primarySmallBtn = {
  background: "linear-gradient(90deg, #5B21B6 0%, #7C3AED 100%)",
  color: "#FFFFFF",
  border: "none",
  borderRadius: "8px",
  padding: "6px 14px",
  fontSize: "12px",
  fontWeight: 700,
  cursor: "pointer",
};

const outlineBtn = {
  padding: "7px 14px",
  borderRadius: "8px",
  border: "1px solid #DDD6FE",
  background: "#FFFFFF",
  color: "#4C1D95",
  fontSize: "12px",
  fontWeight: 700,
  cursor: "pointer",
};

const proceedBtn = {
  display: "inline-flex",
  alignItems: "center",
  gap: "6px",
  padding: "10px 18px",
  borderRadius: "10px",
  border: "none",
  background: "linear-gradient(90deg, #5B21B6 0%, #7C3AED 100%)",
  color: "#FFFFFF",
  fontSize: "13px",
  fontWeight: 700,
  cursor: "pointer",
  boxShadow: "0 6px 16px rgba(109, 40, 217, 0.25)",
};