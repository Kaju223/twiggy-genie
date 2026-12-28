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
  X,
  Printer,
} from "lucide-react";

const API_BASE = (import.meta.env?.VITE_API_URL || "http://[https://twiggy-genie-backend-024v.onrender.com](https://twiggy-genie-backend-024v.onrender.com)").replace(/\/$/, "");

const ORDER_STEPS = [
  "PLACED",
  "ACCEPTED",
  "PREPARING",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

const getToken = () =>
  localStorage.getItem("token") ||
  localStorage.getItem("access_token") ||
  localStorage.getItem("agrisoil_token");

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

const formatDateLabel = (rawDate) => {
  if (!rawDate) return "Just now";
  const str = String(rawDate).trim();
  const hasTz = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(str);
  const normalized =
    !hasTz && /^\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}/.test(str)
      ? `${str.replace(" ", "T")}Z`
      : str;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return str;
  return d.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const normalizeOrder = (raw, idx = 0) => {
  const id = String(raw.id || raw.order_id || raw.confirmation_id || `ORD-${idx + 1}`);
  const restaurant = raw.restaurant || raw.restaurant_name || raw.merchant || raw.restaurant_id || "Restaurant";
  const rawStatus = String(raw.status || raw.state || "PLACED").toUpperCase();
  const status = ORDER_STEPS.includes(rawStatus) ? rawStatus : "PLACED";

  const itemsList = Array.isArray(raw.items)
    ? raw.items.map((it) => ({
        name: it.dish_name || it.name || it.title || "Item",
        qty: Number(it.qty || it.quantity || 1),
        unitPrice: Number(it.unit_price ?? it.price ?? 0),
      }))
    : [];

  const itemsText =
    raw.itemsText ||
    (itemsList.length > 0
      ? itemsList.map((it) => `${it.qty}x ${it.name}`).join(", ")
      : raw.items_summary || "Order items");

  const total = Number(raw.total ?? raw.total_amount ?? raw.amount ?? 0);
  const deliveryFee = itemsList.length > 0 ? 35 : 0;
  const subtotal = Math.max(0, total - deliveryFee);
  const orderedAt = raw.orderedAt || formatDateLabel(raw.created_at);
  const cancelled = rawStatus === "CANCELLED" || Boolean(raw.cancelled);

  return {
    id,
    restaurant,
    status,
    statusLabel: raw.statusLabel || status.replaceAll("_", " "),
    eta: raw.eta || (status === "DELIVERED" ? "Delivered" : "~25 mins"),
    itemsList,
    itemsText,
    orderedAt,
    subtotal,
    deliveryFee,
    total,
    cancelled,
    statusText: raw.statusText || (cancelled ? "Cancelled" : rawStatus === "DELIVERED" ? "Delivered" : rawStatus),
  };
};

export default function Orders() {
  const navigate = useNavigate();
  const [user, setUser] = useState(getInitialUser);
  const [activeOrders, setActiveOrders] = useState([]);
  const [pastOrders, setPastOrders] = useState([]);
  const [cartCount, setCartCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [modalMode, setModalMode] = useState(null); // "details" | "invoice"

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };

    fetch(`${API_BASE}/api/profile`, { headers, cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        const fullAddress =
          data.address && data.city
            ? `${data.address}, ${data.city}`
            : data.address || data.location || data.city || "Address not set";
        const updatedUser = {
          name: data.name || data.full_name || "User",
          address: fullAddress,
          diet: data.diet || data.dietary_preference || "Pure Veg",
          allergens: Array.isArray(data.allergens) ? data.allergens : [],
          budget: data.default_budget || data.budget_per_meal || data.budget || 500,
        };
        setUser(updatedUser);
        localStorage.setItem("twiggy_user_profile", JSON.stringify(updatedUser));
      })
      .catch(() => {});

    fetch(`${API_BASE}/api/cart`, { headers, cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.items)) {
          setCartCount(data.items.reduce((sum, i) => sum + (Number(i.qty) || 1), 0));
        }
      })
      .catch(() => {});

    fetch(`${API_BASE}/api/orders`, { headers, cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw new Error(`Orders API returned ${r.status}`);
        return r.json();
      })
      .then((data) => {
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.orders)
          ? data.orders
          : Array.isArray(data?.items)
          ? data.items
          : [];

        const normalized = list.map(normalizeOrder);
        setActiveOrders(normalized.filter((o) => !o.cancelled && o.status !== "DELIVERED"));
        setPastOrders(normalized.filter((o) => o.cancelled || o.status === "DELIVERED"));
        setErrorMsg("");
      })
      .catch((err) => setErrorMsg(err.message || "Could not load orders."))
      .finally(() => setLoading(false));
  }, []);

  const handleCancelOrder = async (order) => {
    const token = getToken();
    if (token) {
      try {
        await fetch(`${API_BASE}/api/orders/${encodeURIComponent(order.id)}/cancel`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {}
    }

    setActiveOrders((prev) => prev.filter((o) => o.id !== order.id));
    setPastOrders((prev) => [
      { ...order, statusText: "Cancelled", cancelled: true },
      ...prev,
    ]);
  };

  const openModal = (order, mode) => {
    setSelectedOrder(order);
    setModalMode(mode);
  };

  const closeModal = () => {
    setSelectedOrder(null);
    setModalMode(null);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("access_token");
    localStorage.removeItem("agrisoil_token");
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

  return (
    <div style={pageShell}>
      <style>{`
        @keyframes pulseDot {
          0%, 100% { box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.7); }
          50% { box-shadow: 0 0 0 7px rgba(34, 197, 94, 0); }
        }
        @keyframes pulseStep {
          0%, 100% { box-shadow: 0 0 0 0 rgba(109, 40, 217, 0.35); }
          50% { box-shadow: 0 0 0 6px rgba(109, 40, 217, 0); }
        }
        @media print {
          aside, header, section, button, .no-print { display: none !important; }
          body, #root, div { background: #FFFFFF !important; }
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
              <span style={purpleCountBadge}>{cartCount}</span>
            </Link>
            <Link to="/orders" style={{ ...navItem, ...navItemActive }}>
              <Package size={17} />
              <span>My Orders</span>
              <span style={whiteBadge}>{activeOrders.length} Active</span>
            </Link>
            <Link to="/profile" style={navItem}>
              <User size={17} />
              <span>Profile &amp; Guardrails</span>
            </Link>
            <button onClick={handleLogout} style={{ ...navItem, background: "transparent", border: "none", width: "100%", textAlign: "left", cursor: "pointer" }}>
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
              My Orders <span style={{ fontSize: "18px" }}>📦</span>
            </h1>
            <p style={{ fontSize: "12.5px", color: "#6B7280", margin: "2px 0 0" }}>
              Track active orders, view details, cancel, and print invoices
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
          {errorMsg && <div style={errorBox}>{errorMsg}</div>}

          <section>
            <h2 style={sectionHeading}>Active Order ({activeOrders.length})</h2>
            {loading ? (
              <div style={emptyBox}>Loading live orders...</div>
            ) : activeOrders.length === 0 ? (
              <div style={emptyBox}>
                No active orders right now. Browse restaurants or chat with Twiggy Genie to place one!
              </div>
            ) : (
              activeOrders.map((order) => {
                const currentIdx = Math.max(0, ORDER_STEPS.indexOf(order.status));
                return (
                  <div key={order.id} style={activeCard}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px", marginBottom: "22px" }}>
                      <div style={{ fontSize: "15.5px", fontWeight: 800, color: "#140B38" }}>
                        Order #{order.id} • {order.restaurant}
                      </div>
                      <span style={statusPill}>
                        <span style={purpleDot} />
                        {order.statusLabel} 🍳 • ETA {order.eta}
                      </span>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", position: "relative", margin: "12px 0 26px" }}>
                      <div style={{ position: "absolute", top: "11px", left: "10%", right: "10%", height: "3px", background: "#E5E7EB", zIndex: 1 }} />
                      <div
                        style={{
                          position: "absolute",
                          top: "11px",
                          left: "10%",
                          width: `${(currentIdx / (ORDER_STEPS.length - 1)) * 80}%`,
                          height: "3px",
                          background: "#6D28D9",
                          zIndex: 1,
                        }}
                      />
                      {ORDER_STEPS.map((step, idx) => {
                        const done = idx < currentIdx;
                        const active = idx === currentIdx;
                        return (
                          <div key={step} style={{ display: "flex", flexDirection: "column", alignItems: "center", zIndex: 2, width: "20%" }}>
                            <div
                              style={{
                                width: "24px",
                                height: "24px",
                                borderRadius: "50%",
                                background: done ? "#6D28D9" : "#FFFFFF",
                                border: done || active ? "2.5px solid #6D28D9" : "2px solid #D1D5DB",
                                color: "#FFFFFF",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                animation: active ? "pulseStep 2s infinite" : "none",
                              }}
                            >
                              {done && <Check size={13} />}
                              {active && <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#6D28D9" }} />}
                            </div>
                            <span style={{ fontSize: "10px", fontWeight: active ? 800 : done ? 700 : 500, color: active ? "#4C1D95" : done ? "#5B21B6" : "#6B7280", marginTop: "8px", textAlign: "center" }}>
                              {step}{active ? " (Active)" : ""}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div style={{ fontSize: "13px", color: "#374151", fontWeight: 500, marginBottom: "18px" }}>
                      {order.itemsText} • {order.orderedAt} •{" "}
                      <strong style={{ color: "#140B38" }}>Total: ₹{order.total}</strong>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
                      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                        <button onClick={() => navigate("/chat", { state: { initialPrompt: `Track order #${order.id}` } })} style={primaryBtn}>
                          Track in Genie Chat
                        </button>
                        <button onClick={() => handleCancelOrder(order)} style={cancelBtn}>
                          Cancel Order
                        </button>
                      </div>
                      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                        <button onClick={() => openModal(order, "details")} style={outlineBtn}>
                          View Order
                        </button>
                        <button onClick={() => openModal(order, "invoice")} style={outlineBtn}>
                          View Invoice
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </section>

          <section>
            <h2 style={sectionHeading}>Past Orders (History)</h2>
            {loading ? (
              <div style={emptyBox}>Loading order history...</div>
            ) : pastOrders.length === 0 ? (
              <div style={emptyBox}>No past orders yet.</div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                {pastOrders.map((order) => (
                  <div key={order.id} style={historyCard}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", flexWrap: "wrap", marginBottom: "6px" }}>
                      <div style={{ fontSize: "14.5px", fontWeight: 800, color: "#140B38" }}>
                        Order #{order.id} • {order.restaurant}
                      </div>
                      <span style={{ fontSize: "12px", fontWeight: 700, color: order.cancelled ? "#DC2626" : "#059669" }}>
                        {order.cancelled ? "✕ " : "✓ "}{order.statusText}
                      </span>
                    </div>

                    <div style={{ fontSize: "12.5px", color: "#4B5563", marginBottom: "12px" }}>
                      {order.itemsText} • {order.orderedAt} • Total: ₹{order.total}
                    </div>

                    <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                      <button onClick={() => openModal(order, "details")} style={outlineBtn}>
                        View Details
                      </button>
                      <button onClick={() => openModal(order, "invoice")} style={outlineBtn}>
                        View Invoice
                      </button>
                      <button onClick={() => navigate("/restaurants")} style={outlineBtn}>
                        Reorder Items
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      {selectedOrder && (
        <div style={modalBackdrop} onClick={closeModal}>
          <div style={modalCard} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px" }}>
              <h3 style={{ margin: 0, fontSize: "17px", fontWeight: 800, color: "#140B38" }}>
                {modalMode === "invoice" ? "Tax Invoice" : "Order Details"}
              </h3>
              <button onClick={closeModal} style={closeBtn} aria-label="Close">
                <X size={18} />
              </button>
            </div>

            <div style={{ fontSize: "12.5px", color: "#4B5563", lineHeight: 1.6, marginBottom: "14px" }}>
              <div><strong>Order ID:</strong> #{selectedOrder.id}</div>
              <div><strong>Restaurant:</strong> {selectedOrder.restaurant}</div>
              <div><strong>Date:</strong> {selectedOrder.orderedAt}</div>
              <div><strong>Status:</strong> {selectedOrder.statusText}</div>
              {modalMode === "invoice" && (
                <div><strong>Delivery Address:</strong> {user.address}</div>
              )}
            </div>

            <div style={{ borderTop: "1px solid #E5E7EB", borderBottom: "1px solid #E5E7EB", padding: "12px 0", marginBottom: "14px" }}>
              <div style={{ fontSize: "12px", fontWeight: 700, color: "#6B7280", marginBottom: "8px" }}>
                Items Ordered
              </div>
              {selectedOrder.itemsList.length > 0 ? (
                selectedOrder.itemsList.map((it, idx) => (
                  <div key={idx} style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "6px" }}>
                    <span>{it.qty}x {it.name}</span>
                    <span style={{ fontWeight: 600 }}>₹{it.unitPrice * it.qty}</span>
                  </div>
                ))
              ) : (
                <div style={{ fontSize: "13px" }}>{selectedOrder.itemsText}</div>
              )}
            </div>

            <div style={{ fontSize: "13px", display: "flex", flexDirection: "column", gap: "6px", marginBottom: "18px" }}>
              {modalMode === "invoice" && (
                <>
                  <div style={{ display: "flex", justifyContent: "space-between", color: "#4B5563" }}>
                    <span>Subtotal</span>
                    <span>₹{selectedOrder.subtotal}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", color: "#4B5563" }}>
                    <span>Delivery Fee</span>
                    <span>₹{selectedOrder.deliveryFee}</span>
                  </div>
                </>
              )}
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "15px", fontWeight: 800, color: "#140B38" }}>
                <span>Total Amount</span>
                <span>₹{selectedOrder.total}</span>
              </div>
            </div>

            <div className="no-print" style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
              {modalMode === "invoice" && (
                <button onClick={() => window.print()} style={{ ...primaryBtn, display: "inline-flex", alignItems: "center", gap: "6px" }}>
                  <Printer size={14} /> Print / Save PDF
                </button>
              )}
              <button onClick={closeModal} style={outlineBtn}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const pageShell = { display: "flex", minHeight: "100vh", width: "100%", background: "#F5F3FF", fontFamily: "'Inter', system-ui, -apple-system, sans-serif", color: "#140B38" };
const sidebar = { width: "240px", minWidth: "240px", background: "linear-gradient(180deg, #1E1348 0%, #2D1B69 100%)", color: "#FFFFFF", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "20px 14px", boxSizing: "border-box" };
const brandBox = { display: "flex", alignItems: "center", gap: "10px", padding: "0 6px 14px" };
const logoIcon = { width: "36px", height: "36px", borderRadius: "10px", background: "linear-gradient(135deg, #7C3AED 0%, #5B21B6 100%)", display: "flex", alignItems: "center", justifyContent: "center" };
const mcpStatus = { display: "flex", alignItems: "center", gap: "8px", background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "10px", padding: "8px 12px", fontSize: "11.5px", color: "#E9D5FF", fontWeight: 600 };
const greenDot = { width: "8px", height: "8px", borderRadius: "50%", background: "#22C55E", animation: "pulseDot 2s infinite" };
const navItem = { display: "flex", alignItems: "center", gap: "10px", padding: "10px 12px", borderRadius: "10px", color: "#DDD6FE", textDecoration: "none", fontSize: "13px", fontWeight: 600 };
const navItemActive = { background: "linear-gradient(90deg, #6D28D9 0%, #7C3AED 100%)", color: "#FFFFFF", boxShadow: "0 6px 16px rgba(109, 40, 217, 0.35)" };
const navTag = { marginLeft: "auto", fontSize: "9.5px", fontWeight: 700, background: "rgba(167, 139, 250, 0.25)", color: "#E9D5FF", padding: "2px 7px", borderRadius: "999px" };
const purpleCountBadge = { marginLeft: "auto", fontSize: "10.5px", fontWeight: 700, background: "rgba(255,255,255,0.16)", color: "#FFFFFF", padding: "1px 7px", borderRadius: "999px" };
const whiteBadge = { marginLeft: "auto", fontSize: "9.5px", fontWeight: 800, background: "#FFFFFF", color: "#5B21B6", padding: "2px 8px", borderRadius: "999px" };
const sidebarFooter = { display: "flex", alignItems: "center", gap: "10px", padding: "12px 8px 0", borderTop: "1px solid rgba(255,255,255,0.12)" };
const avatarCircle = { width: "34px", height: "34px", borderRadius: "50%", background: "#EDE9FE", color: "#4C1D95", fontSize: "12px", fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 };
const mainArea = { flex: 1, display: "flex", flexDirection: "column", minWidth: 0 };
const topHeader = { background: "#FFFFFF", padding: "16px 28px", borderBottom: "1px solid #EDE9FE", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px", flexWrap: "wrap" };
const guardPill = { display: "inline-flex", alignItems: "center", gap: "5px", padding: "5px 11px", borderRadius: "999px", fontSize: "11.5px", fontWeight: 700, border: "1px solid" };
const contentPadding = { padding: "22px 28px 36px", display: "flex", flexDirection: "column", gap: "24px" };
const sectionHeading = { fontSize: "16px", fontWeight: 800, color: "#140B38", margin: "0 0 12px" };
const activeCard = { background: "#FFFFFF", borderRadius: "18px", padding: "22px 24px", border: "1px solid #EDE9FE", boxShadow: "0 8px 24px rgba(76, 29, 149, 0.05)" };
const statusPill = { display: "inline-flex", alignItems: "center", gap: "6px", background: "#F5F3FF", color: "#5B21B6", border: "1px solid #DDD6FE", borderRadius: "999px", padding: "5px 12px", fontSize: "12px", fontWeight: 700 };
const purpleDot = { width: "7px", height: "7px", borderRadius: "50%", background: "#7C3AED" };
const primaryBtn = { background: "linear-gradient(90deg, #5B21B6 0%, #7C3AED 100%)", color: "#FFFFFF", border: "none", borderRadius: "8px", padding: "9px 16px", fontSize: "12.5px", fontWeight: 700, cursor: "pointer" };
const cancelBtn = { background: "#FFFFFF", color: "#DC2626", border: "1px solid #FECACA", borderRadius: "8px", padding: "9px 16px", fontSize: "12.5px", fontWeight: 700, cursor: "pointer" };
const outlineBtn = { background: "#FFFFFF", color: "#374151", border: "1px solid #D1D5DB", borderRadius: "8px", padding: "8px 14px", fontSize: "12px", fontWeight: 600, cursor: "pointer" };
const historyCard = { background: "#FFFFFF", borderRadius: "16px", padding: "18px 22px", border: "1px solid #EDE9FE", boxShadow: "0 4px 16px rgba(76, 29, 149, 0.04)" };
const emptyBox = { background: "#FFFFFF", border: "1px dashed #DDD6FE", borderRadius: "16px", padding: "28px", textAlign: "center", color: "#6B7280", fontSize: "13px" };
const errorBox = { background: "#FEF2F2", border: "1px solid #FECACA", color: "#991B1B", borderRadius: "12px", padding: "12px 16px", fontSize: "13px", fontWeight: 600 };
const modalBackdrop = { position: "fixed", inset: 0, background: "rgba(20, 11, 56, 0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: "16px" };
const modalCard = { background: "#FFFFFF", borderRadius: "18px", padding: "22px 24px", width: "100%", maxWidth: "460px", boxShadow: "0 20px 50px rgba(20, 11, 56, 0.25)" };
const closeBtn = { background: "#F3F4F6", border: "none", borderRadius: "8px", padding: "6px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#374151" };