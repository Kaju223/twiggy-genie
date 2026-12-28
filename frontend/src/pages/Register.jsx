import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, ArrowRight, Check } from "lucide-react";

const CITIES = ["Delhi", "Bengaluru", "Mumbai", "Hyderabad", "Pune", "Noida"];

const DIETS = [
  { id: "veg", label: "Veg", icon: "🌱" },
  { id: "non-veg", label: "Non-Veg", icon: "🍗" },
  { id: "jain", label: "Jain", icon: "🌾" },
  { id: "eggetarian", label: "Eggetarian", icon: "🥚" },
];

const ALLERGENS = [
  { id: "Peanut", label: "Peanut", icon: "🥜" },
  { id: "Dairy", label: "Dairy", icon: "🥛" },
  { id: "Gluten", label: "Gluten", icon: "🌾" },
  { id: "Tree Nut", label: "Tree Nut", icon: "🌰" },
  { id: "Soy", label: "Soy", icon: "🫘" },
  { id: "Egg", label: "Egg", icon: "🥚" },
  { id: "Shellfish", label: "Shellfish", icon: "🦐" },
];

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    address: "",
    city: "Delhi",
    diet: "veg",
    allergens: ["Peanut", "Dairy"],
    budget: "500",
  });
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const toggleAllergen = (item) => {
    setForm((prev) => ({
      ...prev,
      allergens: prev.allergens.includes(item)
        ? prev.allergens.filter((a) => a !== item)
        : [...prev.allergens, item],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("http://[https://twiggy-genie-backend-024v.onrender.com](https://twiggy-genie-backend-024v.onrender.com)/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          password: form.password,
          confirm_password: form.confirmPassword,
          address: form.address,
          city: form.city,
          diet: form.diet,
          allergens: form.allergens,
          budget_per_meal: Number(form.budget) || 500,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = Array.isArray(data.detail)
          ? data.detail
              .map((err) => `${err.loc?.[1] || "field"}: ${err.msg}`)
              .join(", ")
          : data.detail || "Registration failed";
        setError(msg);
        setLoading(false);
        return;
      }

      localStorage.removeItem("token");
      localStorage.removeItem("access_token");
      localStorage.setItem("twiggy_last_email", form.email);
      localStorage.setItem(
        "twiggy_user_profile",
        JSON.stringify({
          name: form.name,
          email: form.email,
          address: form.city ? `${form.address}, ${form.city}` : form.address,
          diet: form.diet,
          allergens: form.allergens,
          budget: Number(form.budget) || 500,
        })
      );

      if (data.access_token) {
        localStorage.setItem("token", data.access_token);
        navigate("/dashboard");
      } else {
        navigate("/login");
      }
    } catch {
      setError("Cannot connect to backend server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        position: "relative",
        minHeight: "100vh",
        width: "100%",
        overflow: "hidden",
        background: "linear-gradient(135deg, #F9F6FF 0%, #F1EAFF 50%, #E6DAFF 100%)",
        fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
        color: "#140B38",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div style={doodleContainer}>
        <div style={{ ...doodleStyle, top: "15%", left: "6%", fontSize: "32px", opacity: 0.12 }}>🍜</div>
        <div style={{ ...doodleStyle, top: "28%", left: "12%", fontSize: "24px", opacity: 0.1 }}>🥐</div>
        <div style={{ ...doodleStyle, top: "45%", left: "5%", fontSize: "28px", opacity: 0.12 }}>🍕</div>
        <div style={{ ...doodleStyle, top: "65%", left: "9%", fontSize: "26px", opacity: 0.1 }}>🍔</div>
        <div style={{ ...doodleStyle, top: "80%", left: "4%", fontSize: "30px", opacity: 0.12 }}>🍲</div>
        <div style={{ ...doodleStyle, top: "12%", right: "12%", fontSize: "28px", opacity: 0.1 }}>🍣</div>
        <div style={{ ...doodleStyle, top: "25%", right: "6%", fontSize: "32px", opacity: 0.12 }}>🌮</div>
        <div style={{ ...doodleStyle, top: "50%", right: "8%", fontSize: "26px", opacity: 0.1 }}>🍿</div>
        <div style={{ ...doodleStyle, top: "72%", right: "14%", fontSize: "30px", opacity: 0.12 }}>🥗</div>
        <div style={{ ...doodleStyle, top: "85%", right: "5%", fontSize: "24px", opacity: 0.1 }}>🍩</div>
        <div style={{ ...doodleStyle, top: "35%", left: "20%", color: "#C084FC", opacity: 0.25, fontSize: "18px" }}>✦</div>
        <div style={{ ...doodleStyle, top: "60%", right: "22%", color: "#C084FC", opacity: 0.25, fontSize: "20px" }}>✦</div>
        <div style={{ ...doodleStyle, top: "18%", right: "25%", color: "#C084FC", opacity: 0.2, fontSize: "16px" }}>✧</div>
      </div>

      <header style={{ padding: "18px 36px", display: "flex", alignItems: "center", position: "relative", zIndex: 10 }}>
        <Link to="/" style={{ display: "flex", alignItems: "center", gap: "10px", textDecoration: "none" }}>
          <svg width="30" height="30" viewBox="0 0 36 36" fill="none">
            <path d="M11 5v9a3 3 0 0 1-3 3h-1v14H5V17H4a3 3 0 0 1-3-3V5h2v7h2V5h2v7h2V5h2Z" fill="#6D28D9" transform="translate(4 0)" />
            <path d="M25 5c3.3 0 6 3.1 6 7 0 2.9-1.5 5.4-3.7 6.4V31h-4.6V18.4C20.5 17.4 19 14.9 19 12c0-3.9 2.7-7 6-7Z" fill="#7C3AED" />
          </svg>
          <span style={{ fontSize: "20px", fontWeight: 800, color: "#4C1D95", letterSpacing: "-0.02em" }}>
            Twiggy Genie
          </span>
        </Link>
      </header>

      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "12px 20px 40px", position: "relative", zIndex: 10 }}>
        <div style={{
          position: "relative",
          width: "100%",
          maxWidth: "460px",
          background: "#FFFFFF",
          borderRadius: "24px",
          padding: "32px 30px",
          boxShadow: "0 18px 50px rgba(76, 29, 149, 0.12)",
          border: "1px solid #EDE9FE",
          boxSizing: "border-box",
        }}>
          <img
            src="/robo1.png"
            alt="Twiggy Genie Mascot"
            style={{
              position: "absolute",
              top: "-42px",
              right: "-90px",
              width: "190px",
              height: "auto",
              objectFit: "contain",
              pointerEvents: "none",
              zIndex: 15,
            }}
          />

          <div style={{ textAlign: "center", marginBottom: "22px" }}>
            <h1 style={{ fontSize: "26px", fontWeight: 800, margin: "0 0 4px", color: "#140B38" }}>
              Create Account
            </h1>
            <p style={{ fontSize: "13px", color: "#6B7280", margin: 0 }}>
              Set up your food profile &amp; guardrails
            </p>
          </div>

          {error && (
            <div style={{ background: "#FEF2F2", color: "#B91C1C", border: "1px solid #FECACA", borderRadius: "10px", padding: "8px 12px", fontSize: "12.5px", marginBottom: "14px" }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} autoComplete="on">
            <div style={fieldGroup}>
              <label style={labelStyle}>Full Name</label>
              <input
                type="text"
                name="name"
                autoComplete="name"
                required
                placeholder="Enter your full name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                style={inputStyle}
              />
            </div>

            <div style={fieldGroup}>
              <label style={labelStyle}>Email Address</label>
              <input
                type="email"
                name="email"
                autoComplete="email"
                required
                placeholder="Enter your email address"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                style={inputStyle}
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "14px" }}>
              <div>
                <label style={labelStyle}>Password</label>
                <div style={{ position: "relative" }}>
                  <input
                    type={showPass ? "text" : "password"}
                    name="password"
                    autoComplete="new-password"
                    required
                    placeholder="••••••••"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    style={{ ...inputStyle, paddingRight: "34px" }}
                  />
                  <button type="button" onClick={() => setShowPass(!showPass)} style={eyeBtn}>
                    {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <div>
                <label style={labelStyle}>Confirm Password</label>
                <div style={{ position: "relative" }}>
                  <input
                    type={showConfirm ? "text" : "password"}
                    name="confirmPassword"
                    autoComplete="new-password"
                    required
                    placeholder="••••••••"
                    value={form.confirmPassword}
                    onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                    style={{ ...inputStyle, paddingRight: "34px" }}
                  />
                  <button type="button" onClick={() => setShowConfirm(!showConfirm)} style={eyeBtn}>
                    {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: "12px", marginBottom: "16px" }}>
              <div>
                <label style={labelStyle}>Delivery Address</label>
                <input
                  type="text"
                  name="address"
                  autoComplete="street-address"
                  required
                  placeholder="Enter delivery address"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>City</label>
                <select
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  style={{ ...inputStyle, background: "#FFFFFF" }}
                >
                  {CITIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ marginBottom: "16px" }}>
              <label style={labelStyle}>Diet Preference</label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                {DIETS.map((d) => {
                  const active = form.diet === d.id;
                  return (
                    <button
                      type="button"
                      key={d.id}
                      onClick={() => setForm({ ...form, diet: d.id })}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "6px 12px",
                        borderRadius: "999px",
                        fontSize: "12px",
                        fontWeight: 600,
                        cursor: "pointer",
                        border: active ? "1.5px solid #6D28D9" : "1px solid #E5E7EB",
                        background: active ? "#EDE9FE" : "#FFFFFF",
                        color: active ? "#5B21B6" : "#374151",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <span style={{ fontSize: "13px" }}>{d.icon}</span>
                      {d.label}
                      {active && <Check size={12} style={{ marginLeft: "2px" }} />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ marginBottom: "16px" }}>
              <label style={labelStyle}>Allergens &amp; Intolerances (Select to block)</label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "7px" }}>
                {ALLERGENS.map((item) => {
                  const active = form.allergens.includes(item.id);
                  return (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => toggleAllergen(item.id)}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        padding: "5px 10px",
                        borderRadius: "999px",
                        fontSize: "11.5px",
                        fontWeight: 600,
                        cursor: "pointer",
                        border: active ? "1.5px solid #6D28D9" : "1px solid #E5E7EB",
                        background: active ? "#EDE9FE" : "#F9FAFB",
                        color: active ? "#5B21B6" : "#4B5563",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <span style={{ fontSize: "12px" }}>{item.icon}</span>
                      {item.label}
                      {active && <Check size={11} style={{ marginLeft: "1px" }} />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ marginBottom: "22px" }}>
              <label style={labelStyle}>Default Budget (per meal)</label>
              <div style={{ position: "relative" }}>
                <span style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "#6B7280", fontSize: "13px", fontWeight: 600 }}>
                  ₹
                </span>
                <input
                  type="number"
                  min="50"
                  step="50"
                  value={form.budget}
                  onChange={(e) => setForm({ ...form, budget: e.target.value })}
                  style={{ ...inputStyle, paddingLeft: "28px" }}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                width: "100%",
                padding: "12px",
                borderRadius: "10px",
                border: "none",
                background: "linear-gradient(90deg, #5B21B6 0%, #7C3AED 100%)",
                color: "#FFFFFF",
                fontSize: "14.5px",
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                boxShadow: "0 8px 20px rgba(109, 40, 217, 0.25)",
              }}
            >
              {loading ? "Creating..." : "Create Account"}
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>

          <p style={{ textAlign: "center", fontSize: "12.5px", color: "#6B7280", marginTop: "16px", marginBottom: 0 }}>
            Already have an account?{" "}
            <Link to="/login" style={{ color: "#6D28D9", fontWeight: 700, textDecoration: "none" }}>
              Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

const doodleContainer = {
  position: "absolute",
  inset: 0,
  zIndex: 1,
  pointerEvents: "none",
  userSelect: "none",
};

const doodleStyle = {
  position: "absolute",
  fontFamily: "Apple Color Emoji, Segoe UI Emoji, sans-serif",
  filter: "grayscale(10%)",
  transform: "rotate(4deg)",
};

const fieldGroup = { marginBottom: "14px" };
const labelStyle = { display: "block", fontSize: "12px", fontWeight: 700, color: "#1E1B4B", marginBottom: "6px" };
const inputStyle = { width: "100%", padding: "10px 12px", borderRadius: "9px", border: "1px solid #E5E7EB", fontSize: "13px", color: "#140B38", outline: "none", boxSizing: "border-box" };
const eyeBtn = { position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: "#9CA3AF", cursor: "pointer", padding: 0, display: "flex" };