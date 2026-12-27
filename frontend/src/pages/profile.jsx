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
  Edit3,
  ShieldCheck,
  Check,
} from "lucide-react";

const DIET_OPTIONS = [
  { id: "Pure Veg", label: "Pure Vegetarian (Veg Only)" },
  { id: "Eggetarian", label: "Eggetarian" },
  { id: "Non-Veg", label: "Non-Vegetarian" },
];

const ALLERGEN_OPTIONS = [
  { id: "Peanut", label: "Peanuts & Tree Nuts (Peanut-Free)" },
  { id: "Dairy", label: "Dairy Products (Dairy-Free)" },
  { id: "Gluten", label: "Gluten" },
  { id: "Shellfish", label: "Shellfish / Seafood" },
  { id: "Soy", label: "Soy / Mustard" },
];

const getInitialUser = () => {
  try {
    const saved = localStorage.getItem("twiggy_user_profile");
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        name: parsed.name || "User",
        email: parsed.email || localStorage.getItem("twiggy_last_email") || "",
        phone: parsed.phone || "",
        address: parsed.address || "Address not set",
        diet: parsed.diet === "veg" ? "Pure Veg" : parsed.diet || "Pure Veg",
        allergens: Array.isArray(parsed.allergens) ? parsed.allergens : [],
        budget: Number(parsed.budget) || 500,
      };
    }
  } catch {}
  return {
    name: "User",
    email: localStorage.getItem("twiggy_last_email") || "",
    phone: "",
    address: "Address not set",
    diet: "Pure Veg",
    allergens: ["Peanut", "Dairy"],
    budget: 500,
  };
};

export default function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState(getInitialUser);
  const [editingField, setEditingField] = useState(null);
  const [savedMsg, setSavedMsg] = useState("");
  const [cartCount, setCartCount] = useState(2);

  useEffect(() => {
    const token = localStorage.getItem("token") || localStorage.getItem("access_token");
    if (token) {
      fetch("http://127.0.0.1:8000/api/auth/me", {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data) {
            const fullAddress =
              data.address && data.city
                ? `${data.address}, ${data.city}`
                : data.address || data.location || data.city || "Address not set";
            const rawDiet = data.diet || data.dietary_preference || "Pure Veg";
            const normalizedDiet =
              rawDiet.toLowerCase() === "veg" ? "Pure Veg" : rawDiet;
            const updatedUser = {
              name: data.name || data.full_name || "User",
              email: data.email || localStorage.getItem("twiggy_last_email") || "",
              phone: data.phone || "",
              address: fullAddress,
              diet: normalizedDiet,
              allergens: Array.isArray(data.allergens) ? data.allergens : [],
              budget: Number(data.budget_per_meal || data.budget) || 500,
            };
            setUser(updatedUser);
            localStorage.setItem("twiggy_user_profile", JSON.stringify(updatedUser));
          }
        })
        .catch(() => {});

      fetch("http://127.0.0.1:8000/api/cart", {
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
  }, []);

  const showToast = (msg) => {
    setSavedMsg(msg);
    setTimeout(() => setSavedMsg(""), 2500);
  };

  const persistProfile = async (updated, message) => {
    setUser(updated);
    localStorage.setItem("twiggy_user_profile", JSON.stringify(updated));
    setEditingField(null);

    try {
      const token = localStorage.getItem("token") || localStorage.getItem("access_token");
      if (token) {
        await fetch("http://127.0.0.1:8000/api/auth/me", {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: updated.name,
            email: updated.email,
            phone: updated.phone,
            address: updated.address,
            diet: updated.diet,
            allergens: updated.allergens,
            budget_per_meal: Number(updated.budget) || 500,
          }),
        });
      }
    } catch {}

    showToast(message);
  };

  const toggleAllergen = (id) => {
    setUser((prev) => ({
      ...prev,
      allergens: prev.allergens.includes(id)
        ? prev.allergens.filter((a) => a !== id)
        : [...prev.allergens, id],
    }));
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

            <Link to="/orders" style={navItem}>
              <Package size={17} />
              <span>My Orders</span>
              <span style={purpleBadge}>1 Active</span>
            </Link>

            <Link to="/profile" style={{ ...navItem, ...navItemActive }}>
              <User size={17} />
              <span>Profile &amp; Guardrails</span>
              <span style={activeTag}>ACTIVE</span>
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
              Profile &amp; Guardrails <User size={19} color="#6D28D9" />
            </h1>
            <p style={{ fontSize: "12.5px", color: "#6B7280", margin: "2px 0 0" }}>
              Manage your delivery preferences, dietary requirements, and budget limits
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

        {savedMsg && (
          <div style={toastBanner}>
            <Check size={15} /> {savedMsg}
          </div>
        )}

        <div style={contentGrid}>
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <section style={card}>
              <h2 style={cardTitle}>Personal Details</h2>

              <div style={detailRow}>
                <div style={{ flex: 1 }}>
                  <div style={fieldLabel}>Full Name</div>
                  {editingField === "name" ? (
                    <input
                      type="text"
                      value={user.name}
                      onChange={(e) => setUser({ ...user, name: e.target.value })}
                      style={editInput}
                    />
                  ) : (
                    <div style={fieldValue}>{user.name}</div>
                  )}
                </div>
                <button
                  onClick={() => setEditingField(editingField === "name" ? null : "name")}
                  style={iconBtn}
                  title="Edit Name"
                >
                  <Edit3 size={15} />
                </button>
              </div>

              <div style={detailRow}>
                <div style={{ flex: 1 }}>
                  <div style={fieldLabel}>Email</div>
                  {editingField === "email" ? (
                    <input
                      type="email"
                      value={user.email}
                      onChange={(e) => setUser({ ...user, email: e.target.value })}
                      style={editInput}
                    />
                  ) : (
                    <div style={fieldValue}>{user.email || "Not set"}</div>
                  )}
                </div>
                <button
                  onClick={() => setEditingField(editingField === "email" ? null : "email")}
                  style={iconBtn}
                  title="Edit Email"
                >
                  <Edit3 size={15} />
                </button>
              </div>

              <div style={detailRow}>
                <div style={{ flex: 1 }}>
                  <div style={fieldLabel}>Phone</div>
                  {editingField === "phone" ? (
                    <input
                      type="tel"
                      value={user.phone}
                      placeholder="+91 98765 43210"
                      onChange={(e) => setUser({ ...user, phone: e.target.value })}
                      style={editInput}
                    />
                  ) : (
                    <div style={fieldValue}>{user.phone || "Add phone number"}</div>
                  )}
                </div>
                <button
                  onClick={() => setEditingField(editingField === "phone" ? null : "phone")}
                  style={iconBtn}
                  title="Edit Phone"
                >
                  <Edit3 size={15} />
                </button>
              </div>

              <div style={{ ...detailRow, borderBottom: "none", paddingBottom: 0 }}>
                <div style={{ flex: 1 }}>
                  <div style={fieldLabel}>Delivery Address</div>
                  {editingField === "address" ? (
                    <input
                      type="text"
                      value={user.address}
                      onChange={(e) => setUser({ ...user, address: e.target.value })}
                      style={editInput}
                    />
                  ) : (
                    <div style={fieldValue}>{user.address}</div>
                  )}
                </div>
                <button
                  onClick={() => setEditingField(editingField === "address" ? null : "address")}
                  style={iconBtn}
                  title="Edit Address"
                >
                  <Edit3 size={15} />
                </button>
              </div>

              <button
                onClick={() => persistProfile(user, "Personal info updated!")}
                style={outlineBtn}
              >
                Update Personal Info
              </button>
            </section>

            <section style={card}>
              <h2 style={cardTitle}>Budget Guardrail Limit</h2>
              <div style={fieldLabel}>Maximum budget per order</div>

              <div style={{ display: "flex", alignItems: "center", gap: "14px", margin: "12px 0 8px" }}>
                <input
                  type="range"
                  min="100"
                  max="2000"
                  step="50"
                  value={user.budget}
                  onChange={(e) => setUser({ ...user, budget: Number(e.target.value) })}
                  style={{ flex: 1, accentColor: "#6D28D9", cursor: "pointer" }}
                />
                <div style={budgetInputWrap}>
                  <span style={{ color: "#6B7280", fontWeight: 700, fontSize: "13px" }}>₹</span>
                  <input
                    type="number"
                    min="100"
                    max="5000"
                    step="50"
                    value={user.budget}
                    onChange={(e) => setUser({ ...user, budget: Number(e.target.value) })}
                    style={budgetNumInput}
                  />
                </div>
                <span style={{ fontSize: "12px", color: "#6B7280", whiteSpace: "nowrap" }}>
                  per meal/order
                </span>
              </div>

              <div style={{ fontSize: "11.5px", color: "#6B7280", marginBottom: "16px" }}>
                Genie will block orders exceeding this amount during preview.
              </div>

              <button
                onClick={() => persistProfile(user, "Budget limit saved!")}
                style={primaryBtn}
              >
                Save Budget Limit
              </button>
            </section>
          </div>

          <section style={card}>
            <h2 style={cardTitle}>Dietary &amp; Allergen Guardrails</h2>

            <div style={{ marginBottom: "20px" }}>
              <div style={{ ...fieldLabel, marginBottom: "10px" }}>Dietary preference</div>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {DIET_OPTIONS.map((opt) => (
                  <label key={opt.id} style={radioRow}>
                    <input
                      type="radio"
                      name="diet"
                      checked={user.diet === opt.id}
                      onChange={() => setUser({ ...user, diet: opt.id })}
                      style={{ accentColor: "#6D28D9", width: "16px", height: "16px", cursor: "pointer" }}
                    />
                    <span style={{ fontSize: "13px", fontWeight: user.diet === opt.id ? 700 : 500, color: "#1F2937" }}>
                      {opt.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: "20px" }}>
              <div style={{ ...fieldLabel, marginBottom: "10px" }}>Allergen Checklist</div>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {ALLERGEN_OPTIONS.map((item) => {
                  const checked = user.allergens.includes(item.id);
                  return (
                    <label key={item.id} style={radioRow}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAllergen(item.id)}
                        style={{ accentColor: "#16A34A", width: "16px", height: "16px", cursor: "pointer" }}
                      />
                      <span style={{ fontSize: "13px", fontWeight: checked ? 600 : 500, color: "#1F2937" }}>
                        {item.label}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div style={summaryBox}>
              <ShieldCheck size={17} color="#5B21B6" style={{ flexShrink: 0, marginTop: "1px" }} />
              <div style={{ fontSize: "12.5px", color: "#374151", lineHeight: 1.5 }}>
                <strong style={{ color: "#140B38" }}>Active Guardrail:</strong>{" "}
                {user.allergens.length} allergen{user.allergens.length === 1 ? "" : "s"} blocked +{" "}
                {user.diet} enforced. Twiggy Genie AI will strictly intercept non-compliant dishes.
              </div>
            </div>

            <button
              onClick={() => persistProfile(user, "Guardrail preferences saved!")}
              style={primaryBtn}
            >
              Save Guardrail Preferences
            </button>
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

const purpleCountBadge = {
  marginLeft: "auto",
  fontSize: "10.5px",
  fontWeight: 700,
  background: "rgba(255,255,255,0.16)",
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

const activeTag = {
  marginLeft: "auto",
  fontSize: "9.5px",
  fontWeight: 800,
  background: "#FFFFFF",
  color: "#5B21B6",
  padding: "2px 8px",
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

const toastBanner = {
  margin: "16px 28px 0",
  background: "#ECFDF5",
  color: "#047857",
  border: "1px solid #A7F3D0",
  borderRadius: "10px",
  padding: "9px 14px",
  fontSize: "12.5px",
  fontWeight: 700,
  display: "inline-flex",
  alignItems: "center",
  gap: "7px",
  alignSelf: "flex-start",
};

const contentGrid = {
  padding: "22px 28px 36px",
  display: "grid",
  gridTemplateColumns: "1.15fr 1fr",
  gap: "22px",
  alignItems: "start",
};

const card = {
  background: "#FFFFFF",
  borderRadius: "18px",
  padding: "22px 24px",
  border: "1px solid #EDE9FE",
  boxShadow: "0 8px 24px rgba(76, 29, 149, 0.05)",
};

const cardTitle = {
  fontSize: "15.5px",
  fontWeight: 800,
  color: "#140B38",
  margin: "0 0 16px",
};

const detailRow = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "12px",
  paddingBottom: "12px",
  marginBottom: "12px",
  borderBottom: "1px solid #F3F4F6",
};

const fieldLabel = {
  fontSize: "12px",
  fontWeight: 700,
  color: "#1E1B4B",
  marginBottom: "3px",
};

const fieldValue = {
  fontSize: "13px",
  color: "#4B5563",
};

const editInput = {
  width: "100%",
  padding: "7px 10px",
  borderRadius: "8px",
  border: "1px solid #C4B5FD",
  fontSize: "13px",
  color: "#140B38",
  outline: "none",
  boxSizing: "border-box",
};

const iconBtn = {
  background: "transparent",
  border: "none",
  color: "#6D28D9",
  cursor: "pointer",
  padding: "6px",
  borderRadius: "8px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};

const outlineBtn = {
  marginTop: "16px",
  background: "#FFFFFF",
  color: "#374151",
  border: "1px solid #D1D5DB",
  borderRadius: "8px",
  padding: "8px 14px",
  fontSize: "12px",
  fontWeight: 700,
  cursor: "pointer",
};

const budgetInputWrap = {
  display: "inline-flex",
  alignItems: "center",
  gap: "4px",
  border: "1px solid #D1D5DB",
  borderRadius: "8px",
  padding: "6px 10px",
  background: "#FFFFFF",
  width: "84px",
};

const budgetNumInput = {
  border: "none",
  outline: "none",
  width: "100%",
  fontSize: "13px",
  fontWeight: 700,
  color: "#140B38",
};

const radioRow = {
  display: "flex",
  alignItems: "center",
  gap: "9px",
  cursor: "pointer",
};

const summaryBox = {
  display: "flex",
  alignItems: "flex-start",
  gap: "10px",
  background: "#F5F3FF",
  border: "1px solid #DDD6FE",
  borderRadius: "12px",
  padding: "12px 14px",
  marginBottom: "18px",
};

const primaryBtn = {
  background: "linear-gradient(90deg, #5B21B6 0%, #7C3AED 100%)",
  color: "#FFFFFF",
  border: "none",
  borderRadius: "9px",
  padding: "10px 18px",
  fontSize: "12.5px",
  fontWeight: 700,
  cursor: "pointer",
  boxShadow: "0 6px 16px rgba(109, 40, 217, 0.22)",
};