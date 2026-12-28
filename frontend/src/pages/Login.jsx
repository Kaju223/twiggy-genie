import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, ArrowRight } from "lucide-react";

const API_BASE = (
  import.meta.env?.VITE_API_BASE_URL ||
  import.meta.env?.VITE_API_BASE_URL ||
  "https://twiggy-genie-backend-024v.onrender.com"
).replace(/\/$/, "");

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const savedEmail = localStorage.getItem("twiggy_last_email");
    if (savedEmail) {
      setEmail(savedEmail);
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = Array.isArray(data.detail)
          ? data.detail[0]?.msg || "Invalid email or password"
          : data.detail || "Invalid email or password";
        setError(msg);
        setLoading(false);
        return;
      }

      const jwt = data.access_token || data.token || data.jwt;
      if (jwt) {
        localStorage.removeItem("twiggy_user_profile");
        localStorage.setItem("token", jwt);
        localStorage.setItem("access_token", jwt);
      }

      if (data.user) {
        localStorage.setItem(
          "twiggy_user_profile",
          JSON.stringify({
            name: data.user.name || data.user.full_name || "User",
            email: data.user.email || email,
            address:
              data.user.address && data.user.city
                ? `${data.user.address}, ${data.user.city}`
                : data.user.address || data.user.city || "",
            diet: data.user.diet || data.user.dietary_preference || "Pure Veg",
            allergens: Array.isArray(data.user.allergens)
              ? data.user.allergens
              : [],
            budget: data.user.budget_per_meal || data.user.budget || 500,
          })
        );
      }
      if (remember) {
        localStorage.setItem("twiggy_last_email", email);
      } else {
        localStorage.removeItem("twiggy_last_email");
      }
      navigate("/dashboard");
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
        background: "linear-gradient(135deg, #F8F5FF 0%, #EFE8FF 55%, #E3D7FF 100%)",
        fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
        color: "#140B38",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div style={doodleContainer}>
        <div style={{ ...doodleStyle, top: "12%", left: "5%", fontSize: "32px", opacity: 0.12 }}>🍜</div>
        <div style={{ ...doodleStyle, top: "25%", left: "10%", fontSize: "24px", opacity: 0.1 }}>🥐</div>
        <div style={{ ...doodleStyle, top: "42%", left: "4%", fontSize: "28px", opacity: 0.12 }}>🍕</div>
        <div style={{ ...doodleStyle, top: "62%", left: "8%", fontSize: "26px", opacity: 0.1 }}>🍔</div>
        <div style={{ ...doodleStyle, top: "82%", left: "6%", fontSize: "30px", opacity: 0.12 }}>🍲</div>
        <div style={{ ...doodleStyle, top: "15%", right: "14%", fontSize: "28px", opacity: 0.1 }}>🍣</div>
        <div style={{ ...doodleStyle, top: "30%", right: "8%", fontSize: "32px", opacity: 0.12 }}>🌮</div>
        <div style={{ ...doodleStyle, top: "48%", right: "12%", fontSize: "26px", opacity: 0.1 }}>🍿</div>
        <div style={{ ...doodleStyle, top: "68%", right: "18%", fontSize: "30px", opacity: 0.12 }}>🥗</div>
        <div style={{ ...doodleStyle, top: "85%", right: "10%", fontSize: "24px", opacity: 0.1 }}>🍩</div>
        <div style={{ ...doodleStyle, top: "32%", left: "22%", color: "#C084FC", opacity: 0.25, fontSize: "18px" }}>✦</div>
        <div style={{ ...doodleStyle, top: "58%", right: "24%", color: "#C084FC", opacity: 0.25, fontSize: "20px" }}>✦</div>
        <div style={{ ...doodleStyle, top: "18%", right: "28%", color: "#C084FC", opacity: 0.2, fontSize: "16px" }}>✧</div>
        <div style={{ ...doodleStyle, top: "22%", left: "15%", color: "#EC4899", opacity: 0.12, fontSize: "18px" }}>❤️</div>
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

      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px", position: "relative", zIndex: 10 }}>
        <div
          style={{
            position: "relative",
            width: "100%",
            maxWidth: "420px",
            background: "#FFFFFF",
            borderRadius: "24px",
            padding: "36px 32px",
            boxShadow: "0 18px 50px rgba(76, 29, 149, 0.12)",
            border: "1px solid #EDE9FE",
            boxSizing: "border-box",
          }}
        >
          <div style={{ textAlign: "center", marginBottom: "24px" }}>
            <h1 style={{ fontSize: "26px", fontWeight: 800, margin: "0 0 6px", color: "#140B38" }}>
              Welcome Back!
            </h1>
            <p style={{ fontSize: "13px", color: "#6B7280", margin: 0 }}>
              Order from any AI Assistant, safely and smartly!
            </p>
          </div>

          {error && (
            <div style={{ background: "#FEF2F2", color: "#B91C1C", border: "1px solid #FECACA", borderRadius: "10px", padding: "8px 12px", fontSize: "12.5px", marginBottom: "14px" }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} autoComplete="on">
            <div style={{ marginBottom: "16px" }}>
              <label htmlFor="login-email" style={labelStyle}>Email Address</label>
              <input
                id="login-email"
                type="email"
                name="email"
                autoComplete="email"
                required
                placeholder="Enter your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={inputStyle}
              />
            </div>

            <div style={{ marginBottom: "14px" }}>
              <label htmlFor="login-password" style={labelStyle}>Password</label>
              <div style={{ position: "relative" }}>
                <input
                  id="login-password"
                  type={showPass ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{ ...inputStyle, paddingRight: "36px" }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  style={{
                    position: "absolute",
                    right: "10px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    color: "#9CA3AF",
                    cursor: "pointer",
                    padding: 0,
                    display: "flex",
                  }}
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "12.5px", marginBottom: "22px" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "6px", color: "#374151", cursor: "pointer" }}>
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                Remember me
              </label>
              <Link to="/login" style={{ color: "#6D28D9", fontWeight: 600, textDecoration: "none" }}>
                Forgot Password?
              </Link>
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
              {loading ? "Logging in..." : "Login"}
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>

          <p style={{ textAlign: "center", fontSize: "12.5px", color: "#6B7280", marginTop: "18px", marginBottom: 0 }}>
            Don&apos;t have an account?{" "}
            <Link to="/register" style={{ color: "#6D28D9", fontWeight: 700, textDecoration: "none" }}>
              Sign Up
            </Link>
          </p>

          <img
            src="/robo 2.png"
            alt="Twiggy Genie Robot Mascot"
            style={{
              position: "absolute",
              right: "-195px",
              bottom: "-45px",
              width: "280px",
              height: "auto",
              objectFit: "contain",
              pointerEvents: "none",
              zIndex: 15,
            }}
          />
        </div>
      </div>
    </div>
  );
}

const doodleContainer = { position: "absolute", inset: 0, zIndex: 1, pointerEvents: "none", userSelect: "none" };
const doodleStyle = { position: "absolute", fontFamily: "Apple Color Emoji, Segoe UI Emoji, sans-serif", filter: "grayscale(10%)", transform: "rotate(4deg)" };
const labelStyle = { display: "block", fontSize: "12px", fontWeight: 700, color: "#1E1B4B", marginBottom: "6px" };
const inputStyle = { width: "100%", padding: "10px 12px", borderRadius: "9px", border: "1px solid #E5E7EB", fontSize: "13px", color: "#140B38", outline: "none", boxSizing: "border-box" };