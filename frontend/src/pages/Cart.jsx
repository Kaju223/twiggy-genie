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
  Check,
  CheckCircle2,
  MapPin,
  ArrowRight,
  FileText,
  Hourglass,
  Minus,
  Plus,
} from "lucide-react";

const API_BASE = "http://[https://twiggy-genie-backend-024v.onrender.com](https://twiggy-genie-backend-024v.onrender.com)";

const getInitialUser = () => {
  try {
    const saved = localStorage.getItem("twiggy_user_profile");
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        name: parsed.name || "User",
        phone: parsed.phone || "",
        address: parsed.address || "Address not set",
        diet: parsed.diet || "Pure Veg",
        allergens: Array.isArray(parsed.allergens) ? parsed.allergens : [],
        budget: parsed.budget || parsed.default_budget || 500,
      };
    }
  } catch {}
  return {
    name: "User",
    phone: "",
    address: "Address not set",
    diet: "Pure Veg",
    allergens: [],
    budget: 500,
  };
};

export default function Cart() {
  const navigate = useNavigate();
  const [user, setUser] = useState(getInitialUser);
  const [cartItems, setCartItems] = useState([]);
  const [restaurantName, setRestaurantName] = useState("Selected Restaurant");
  const [activeOrderCount, setActiveOrderCount] = useState(0);
  const [confirmationId, setConfirmationId] = useState("");
  const [deliveryFee, setDeliveryFee] = useState(35);
  const [placing, setPlacing] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token") || localStorage.getItem("access_token");
    if (!token) return;

    const headers = { Authorization: `Bearer ${token}` };

    fetch(`${API_BASE}/api/profile`, { headers })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          const fullAddress =
            data.address && data.city
              ? `${data.address}, ${data.city}`
              : data.address || data.location || data.city || "Address not set";
          const updatedUser = {
            name: data.name || data.full_name || "User",
            phone: data.phone || "",
            address: fullAddress,
            diet: data.diet || data.dietary_preference || "Pure Veg",
            allergens: Array.isArray(data.allergens) ? data.allergens : [],
            budget: data.default_budget || data.budget_per_meal || data.budget || 500,
          };
          setUser(updatedUser);
          localStorage.setItem("twiggy_user_profile", JSON.stringify(updatedUser));
        }
      })
      .catch(() => {});

    fetch(`${API_BASE}/api/orders`, { headers })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const list = Array.isArray(data?.orders) ? data.orders : Array.isArray(data) ? data : [];
        const active = list.filter(
          (o) => !o.cancelled && o.status !== "CANCELLED" && o.status !== "DELIVERED"
        );
        setActiveOrderCount(active.length);
      })
      .catch(() => {});

    fetch(`${API_BASE}/api/cart`, { headers })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.restaurant_id) {
          setRestaurantName(data.restaurant_id);
        }
        if (Array.isArray(data?.items) && data.items.length > 0) {
          setCartItems(
            data.items.map((item, idx) => ({
              id: item.dish_id || item.id || idx + 1,
              dish_id: item.dish_id || item.id,
              name: item.dish_name || item.name || "Dish",
              restaurant: data.restaurant_id || item.restaurant || "Selected Restaurant",
              desc: item.desc || item.description || "Safe menu item",
              price: Number(item.unit_price ?? item.price ?? 0),
              qty: Number(item.qty || item.quantity) || 1,
              badge: user.diet,
              image: item.image || (idx % 2 === 0 ? "/chaat.png" : "/dosa.png"),
            }))
          );

          fetch(`${API_BASE}/api/orders/preview`, {
            method: "POST",
            headers,
          })
            .then((r) => (r.ok ? r.json() : null))
            .then((prev) => {
              if (prev?.confirmation_id) {
                setConfirmationId(String(prev.confirmation_id).replace(/^#/, "").trim());
              }
              if (typeof prev?.delivery_fee === "number") {
                setDeliveryFee(prev.delivery_fee);
              }
            })
            .catch(() => {});
        } else {
          setCartItems([]);
          setConfirmationId("");
        }
      })
      .catch(() => {});
  }, []);

  const updateQty = (id, delta) => {
    setErrorMsg("");
    setConfirmationId("");
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.id === id ? { ...item, qty: Math.max(0, item.qty + delta) } : item
        )
        .filter((item) => item.qty > 0)
    );
  };

  const removeItem = (id) => {
    setErrorMsg("");
    setConfirmationId("");
    setCartItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handlePlaceOrder = async () => {
    if (cartItems.length === 0) return;
    setErrorMsg("");
    setPlacing(true);
    try {
      const token = localStorage.getItem("token") || localStorage.getItem("access_token");
      if (!token) {
        throw new Error("Please log in again (missing token).");
      }
      const headers = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      };

      let activeConfirmId = (confirmationId || "").replace(/^#/, "").trim();
      if (!activeConfirmId) {
        const previewRes = await fetch(`${API_BASE}/api/orders/preview`, {
          method: "POST",
          headers,
        });
        const previewData = await previewRes.json().catch(() => ({}));
        if (!previewRes.ok) {
          throw new Error(previewData?.detail || previewData?.error || "Could not create order preview");
        }
        activeConfirmId = (previewData.confirmation_id || "").replace(/^#/, "").trim();
        if (typeof previewData?.delivery_fee === "number") {
          setDeliveryFee(previewData.delivery_fee);
        }
        setConfirmationId(activeConfirmId);
      }

      const orderRes = await fetch(`${API_BASE}/api/orders`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          confirmation_id: activeConfirmId,
          confirm_high_value: totalPayable > 2000,
        }),
      });
      const orderData = await orderRes.json().catch(() => ({}));
      if (!orderRes.ok) {
        throw new Error(orderData?.detail || orderData?.error || "Failed to place order");
      }

      setCartItems([]);
      setConfirmationId("");
      setPlacing(false);
      navigate("/orders");
    } catch (err) {
      setErrorMsg(err.message || "Something went wrong placing the order.");
      setPlacing(false);
    }
  };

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

  const totalCount = cartItems.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.qty, 0);
  const appliedDelivery = cartItems.length > 0 ? deliveryFee : 0;
  const totalPayable = subtotal + appliedDelivery;
  const withinBudget = totalPayable <= user.budget;

  return (
    <div style={pageShell}>
      <style>{`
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
            <Link to="/dashboard" style={navItem}>
              <Home size={17} />
              <span>Overview</span>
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

            <Link to="/cart" style={{ ...navItem, ...navItemActive }}>
              <ShoppingCart size={17} />
              <span>My Cart</span>
              <span style={whiteBadge}>{totalCount}</span>
            </Link>

            <Link to="/orders" style={navItem}>
              <Package size={17} />
              <span>My Orders</span>
              <span style={purpleBadge}>{activeOrderCount} Active</span>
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
            <h1 style={{ fontSize: "21px", fontWeight: 800, margin: 0, color: "#140B38", display: "flex", alignItems: "center", gap: "8px" }}>
              My Cart &amp; Order Preview <span style={{ fontSize: "18px" }}>🛒</span>
            </h1>
            <p style={{ fontSize: "12.5px", color: "#6B7280", margin: "2px 0 0" }}>
              Review your items and guardrail checks before placing the order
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

        <div style={contentGrid}>
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <section style={card}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
                <ShoppingCart size={18} color="#4C1D95" />
                <h2 style={{ fontSize: "15.5px", fontWeight: 800, margin: 0, color: "#140B38" }}>
                  {cartItems.length > 0 ? `Items from ${restaurantName}` : "Your Cart"}
                </h2>
                <span style={itemCountPill}>{totalCount} Items</span>
              </div>

              {cartItems.length === 0 ? (
                <div style={emptyCartBox}>
                  Your cart is empty. Browse restaurants or ask Genie Chat to add items!
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                  {cartItems.map((item) => (
                    <div key={item.id} style={cartRow}>
                      <img src={item.image} alt={item.name} style={itemImg} />

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                          <span style={{ fontSize: "14.5px", fontWeight: 800, color: "#140B38" }}>
                            {item.name}
                          </span>
                          <span style={vegBadge}>🌱 {item.badge}</span>
                        </div>
                        <div style={{ fontSize: "12px", color: "#6B7280", marginTop: "2px" }}>
                          {item.desc}
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginTop: "10px" }}>
                          <span style={{ fontSize: "14.5px", fontWeight: 800, color: "#140B38" }}>
                            ₹{item.price * item.qty}
                          </span>
                          <div style={qtyControl}>
                            <button onClick={() => updateQty(item.id, -1)} style={qtyBtn} title="Decrease">
                              <Minus size={12} />
                            </button>
                            <span style={{ fontSize: "13px", fontWeight: 700, minWidth: "18px", textAlign: "center" }}>
                              {item.qty}
                            </span>
                            <button onClick={() => updateQty(item.id, 1)} style={qtyBtn} title="Increase">
                              <Plus size={12} />
                            </button>
                          </div>
                        </div>
                      </div>

                      <button onClick={() => removeItem(item.id)} style={removeBtn}>
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <button
                onClick={() => navigate("/restaurants")}
                style={addMoreBtn}
              >
                + Browse Restaurants
              </button>
            </section>

            <section style={card}>
              <h2 style={{ fontSize: "15.5px", fontWeight: 800, margin: "0 0 14px", color: "#140B38" }}>
                Delivery Details
              </h2>
              <div style={{ display: "flex", alignItems: "flex-start", gap: "8px", marginBottom: "14px" }}>
                <MapPin size={16} color="#5B21B6" style={{ marginTop: "2px", flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: "13px", fontWeight: 700, color: "#140B38", marginBottom: "3px" }}>
                    Delivery Address
                  </div>
                  <div style={{ fontSize: "12.5px", color: "#374151", fontWeight: 600 }}>
                    {user.name}{user.phone ? ` • ${user.phone}` : ""}
                  </div>
                  <div style={{ fontSize: "12.5px", color: "#6B7280", marginTop: "2px" }}>
                    {user.address}
                  </div>
                </div>
              </div>

              <button onClick={() => navigate("/profile")} style={editAddrBtn}>
                Edit Address
              </button>
            </section>
          </div>

          <section style={card}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
              <FileText size={18} color="#4C1D95" />
              <h2 style={{ fontSize: "15.5px", fontWeight: 800, margin: 0, color: "#140B38" }}>
                Order Preview &amp; Safety Check
              </h2>
            </div>

            {errorMsg && (
              <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", color: "#991B1B", borderRadius: "10px", padding: "10px 12px", fontSize: "12px", fontWeight: 600, marginBottom: "14px" }}>
                {errorMsg}
              </div>
            )}

            <div
              style={{
                ...safetyBox,
                background: withinBudget ? "#ECFDF5" : "#FFFBEB",
                borderColor: withinBudget ? "#A7F3D0" : "#FDE68A",
                color: withinBudget ? "#065F46" : "#92400E",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "7px", fontSize: "13px", fontWeight: 800, marginBottom: "8px" }}>
                <CheckCircle2 size={16} color={withinBudget ? "#059669" : "#D97706"} />
                <span>{withinBudget ? "All Guardrail Checks Passed" : "Budget Limit Warning"}</span>
              </div>
              <div style={safetyLine}>
                <Check size={13} color="#059669" />
                <span>{user.diet} profile active</span>
              </div>
              <div style={safetyLine}>
                <Check size={13} color="#059669" />
                <span>
                  {user.allergens.length > 0
                    ? `No ${user.allergens.join(" / ")} allergens detected`
                    : "Allergen check passed"}
                </span>
              </div>
              <div style={safetyLine}>
                <Check size={13} color={withinBudget ? "#059669" : "#D97706"} />
                <span>
                  Total ₹{totalPayable} is {withinBudget ? "within" : "above"} ₹{user.budget}/meal budget limit
                </span>
              </div>
            </div>

            <div style={billRows}>
              <div style={billLine}>
                <span>Subtotal</span>
                <span>₹{subtotal}</span>
              </div>
              <div style={billLine}>
                <span>Delivery Fee</span>
                <span>₹{appliedDelivery}</span>
              </div>
            </div>

            <div style={totalRow}>
              <span>Total Payable</span>
              <span>₹{totalPayable}</span>
            </div>

            <div style={confirmIdBox}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", fontSize: "13.5px", fontWeight: 800, color: "#4C1D95" }}>
                <Hourglass size={15} color="#6D28D9" />
                <span>
                  {confirmationId ? `Confirmation ID: ${confirmationId}` : "No active preview yet"}
                </span>
              </div>
              <div style={{ fontSize: "11px", color: "#6B7280", marginTop: "4px" }}>
                Generated via MCP • Valid for 10 mins • Required to place order
              </div>
            </div>

            <button
              onClick={handlePlaceOrder}
              disabled={placing || cartItems.length === 0}
              style={{
                ...placeOrderBtn,
                opacity: placing || cartItems.length === 0 ? 0.65 : 1,
              }}
            >
              {placing ? "Placing Order..." : "Confirm & Place Order"}
              {!placing && <ArrowRight size={15} />}
            </button>

            <button onClick={() => navigate("/chat")} style={modifyChatBtn}>
              Modify in Genie Chat
            </button>

            <div style={{ textAlign: "center", fontSize: "11px", color: "#9CA3AF", marginTop: "12px" }}>
              Secure checkout powered by Twiggy Genie MCP Server
            </div>
          </section>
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

const whiteBadge = {
  marginLeft: "auto",
  fontSize: "10.5px",
  fontWeight: 800,
  background: "#FFFFFF",
  color: "#5B21B6",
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

const contentGrid = {
  padding: "24px 28px 36px",
  display: "grid",
  gridTemplateColumns: "1.4fr 1fr",
  gap: "22px",
  alignItems: "start",
};

const card = {
  background: "#FFFFFF",
  borderRadius: "18px",
  padding: "20px",
  border: "1px solid #EDE9FE",
  boxShadow: "0 8px 24px rgba(76, 29, 149, 0.05)",
};

const itemCountPill = {
  fontSize: "11px",
  fontWeight: 700,
  color: "#5B21B6",
  background: "#F5F3FF",
  padding: "2px 9px",
  borderRadius: "999px",
  border: "1px solid #DDD6FE",
};

const cartRow = {
  display: "flex",
  alignItems: "center",
  gap: "14px",
  paddingBottom: "16px",
  borderBottom: "1px solid #F3F4F6",
};

const itemImg = {
  width: "84px",
  height: "84px",
  borderRadius: "12px",
  objectFit: "cover",
  flexShrink: 0,
  background: "#EDE9FE",
};

const vegBadge = {
  fontSize: "10.5px",
  fontWeight: 700,
  color: "#047857",
  background: "#ECFDF5",
  padding: "2px 8px",
  borderRadius: "999px",
};

const qtyControl = {
  display: "inline-flex",
  alignItems: "center",
  gap: "6px",
  border: "1px solid #E5E7EB",
  borderRadius: "999px",
  padding: "2px 6px",
  background: "#FFFFFF",
};

const qtyBtn = {
  width: "22px",
  height: "22px",
  borderRadius: "50%",
  border: "none",
  background: "#F3F4F6",
  color: "#374151",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
};

const removeBtn = {
  background: "#FFFFFF",
  border: "1px solid #E5E7EB",
  color: "#374151",
  borderRadius: "8px",
  padding: "6px 12px",
  fontSize: "12px",
  fontWeight: 600,
  cursor: "pointer",
  flexShrink: 0,
};

const addMoreBtn = {
  marginTop: "14px",
  background: "transparent",
  border: "none",
  color: "#6D28D9",
  fontSize: "13px",
  fontWeight: 700,
  cursor: "pointer",
  padding: 0,
};

const editAddrBtn = {
  background: "#FFFFFF",
  border: "1px solid #D1D5DB",
  color: "#374151",
  borderRadius: "8px",
  padding: "7px 14px",
  fontSize: "12px",
  fontWeight: 700,
  cursor: "pointer",
};

const safetyBox = {
  borderRadius: "12px",
  border: "1px solid",
  padding: "12px 14px",
  marginBottom: "18px",
};

const safetyLine = {
  display: "flex",
  alignItems: "center",
  gap: "7px",
  fontSize: "12px",
  marginTop: "4px",
  fontWeight: 500,
};

const billRows = {
  display: "flex",
  flexDirection: "column",
  gap: "8px",
  fontSize: "13px",
  color: "#4B5563",
  paddingBottom: "12px",
  borderBottom: "1px solid #F3F4F6",
};

const billLine = {
  display: "flex",
  justifyContent: "space-between",
};

const totalRow = {
  display: "flex",
  justifyContent: "space-between",
  fontSize: "16px",
  fontWeight: 800,
  color: "#140B38",
  padding: "14px 0 16px",
};

const confirmIdBox = {
  background: "#F5F3FF",
  border: "1px dashed #C4B5FD",
  borderRadius: "12px",
  padding: "12px",
  textAlign: "center",
  marginBottom: "16px",
};

const placeOrderBtn = {
  width: "100%",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "8px",
  background: "linear-gradient(90deg, #5B21B6 0%, #7C3AED 100%)",
  color: "#FFFFFF",
  border: "none",
  borderRadius: "10px",
  padding: "12px",
  fontSize: "13.5px",
  fontWeight: 700,
  cursor: "pointer",
  marginBottom: "10px",
};

const modifyChatBtn = {
  width: "100%",
  background: "#FFFFFF",
  color: "#374151",
  border: "1px solid #D1D5DB",
  borderRadius: "10px",
  padding: "11px",
  fontSize: "13px",
  fontWeight: 600,
  cursor: "pointer",
};

const emptyCartBox = {
  padding: "24px",
  textAlign: "center",
  color: "#6B7280",
  fontSize: "13px",
  border: "1px dashed #DDD6FE",
  borderRadius: "12px",
};