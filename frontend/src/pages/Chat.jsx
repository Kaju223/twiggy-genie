import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Home,
  MessageSquare,
  UtensilsCrossed,
  ShoppingCart,
  Package,
  User,
  LogOut,
  Send,
  ShieldCheck,
  AlertTriangle,
  Wrench,
  Check,
  Mic,
  MicOff,
} from "lucide-react";

const API_BASE = (import.meta.env?.VITE_API_URL || "http://[https://twiggy-genie-backend-024v.onrender.com](https://twiggy-genie-backend-024v.onrender.com)").replace(/\/$/, "");
const CHAT_STORAGE_KEY = "twiggy_chat_messages";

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
    allergens: ["Peanut", "Dairy"],
    budget: 500,
  };
};

const getNowTime = () =>
  new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const formatTraceChips = (data) => {
  if (Array.isArray(data.tool_trace) && data.tool_trace.length > 0) {
    return data.tool_trace.map((t) => {
      const err = t?.result?.error ? ` (${t.result.error})` : " ✓";
      return `${t.tool}${err}`;
    });
  }
  return data.tools || ["mcp_agent • Processed ✓"];
};

const normalizePreview = (data) => {
  const p = data.preview;
  const cid = data.confirmation_id || p?.confirmation_id;
  if (!p && !cid) return null;

  const items = Array.isArray(p?.items)
    ? p.items.map((it) =>
        typeof it === "string"
          ? it
          : `${it.qty || 1}x ${it.name || it.dish_name} — ₹${it.subtotal ?? (it.qty || 1) * (it.unit_price || 0)}`
      )
    : [];

  return {
    restaurant: p?.restaurant || p?.restaurant_id || "Selected Restaurant",
    items,
    subtotal: p?.subtotal ?? 0,
    delivery: p?.delivery ?? p?.delivery_fee ?? 35,
    total: p?.total ?? p?.total_amount ?? 0,
    confirmationId: cid,
    requiresHighValueReconfirmation: Boolean(
      p?.requires_high_value_reconfirmation || p?.high_value_warning || (p?.total_amount ?? 0) > 2000
    ),
  };
};

const INITIAL_MESSAGES = [
  {
    id: 1,
    role: "user",
    text: "Show me a spicy pure veg meal under ₹300, no peanuts",
    time: "12:34 PM",
  },
  {
    id: 2,
    role: "assistant",
    tools: ["search_restaurants ✓", "get_menu ✓"],
    text: "I searched nearby pure veg restaurants matching your peanut-free guardrails. Here are safe options from Chaat Hub 1 (Veg Only):",
    dishes: [
      {
        name: "Special Veg Thali — ₹220",
        desc: "Spicy North Indian thali with dal, veg subji, rice, roti, salad.",
        tag: "Peanut-free, Safe",
      },
      {
        name: "Chola Bhature — ₹140",
        desc: "Spicy chole with 2 fluffy bhature.",
        tag: "Peanut-free, Safe",
      },
    ],
    warning: "Note: Blocked Paneer Makhani — contains dairy/peanut trace (matches your allergy filter).",
    footerText: "Would you like me to add either of these to your cart?",
  },
];

const getInitialMessages = () => {
  try {
    const saved = sessionStorage.getItem(CHAT_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {}
  return INITIAL_MESSAGES;
};

export default function Chat() {
  const navigate = useNavigate();
  const location = useLocation();
  const bottomRef = useRef(null);
  const recognitionRef = useRef(null);

  const [user, setUser] = useState(getInitialUser);
  const [messages, setMessages] = useState(getInitialMessages);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [placedId, setPlacedId] = useState(null);
  const [listening, setListening] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [activeOrderCount, setActiveOrderCount] = useState(0);

  const SpeechRecognitionCtor =
    typeof window !== "undefined"
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  const refreshSidebarCounts = () => {
    const token = localStorage.getItem("token") || localStorage.getItem("access_token");
    if (!token) return;
    const headers = { Authorization: `Bearer ${token}` };

    fetch(`${API_BASE}/api/cart`, { headers })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.items)) {
          setCartCount(data.items.reduce((sum, i) => sum + (Number(i.qty) || 1), 0));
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
  };

  useEffect(() => {
    try {
      sessionStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages));
    } catch {}
  }, [messages]);

  useEffect(() => {
    const token = localStorage.getItem("token") || localStorage.getItem("access_token");
    if (!token) return;

    fetch(`${API_BASE}/api/profile`, {
      headers: { Authorization: `Bearer ${token}` },
    })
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

    refreshSidebarCounts();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  useEffect(() => {
    const prompt = location.state?.initialPrompt;
    if (prompt) {
      sendMessage(prompt);
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  const toggleVoiceInput = () => {
    if (!SpeechRecognitionCtor) return;
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const rec = new SpeechRecognitionCtor();
    rec.lang = "en-IN";
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);

    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const sendMessage = async (textToSend, extraPayload = {}) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed) return;

    const userMsg = {
      id: Date.now(),
      role: "user",
      text: trimmed,
      time: getNowTime(),
    };
    const nextHistory = [...messages, userMsg]
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.text || "" }));

    setMessages((prev) => [...prev, userMsg]);
    if (textToSend === undefined) setInput("");
    setSending(true);

    try {
      const token = localStorage.getItem("token") || localStorage.getItem("access_token");
      const res = await fetch(`${API_BASE}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory,
          ...extraPayload,
        }),
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const preview = normalizePreview(data);

      if (data.order?.order_id && extraPayload.confirmation_id) {
        setPlacedId(extraPayload.confirmation_id);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "assistant",
          tools: formatTraceChips(data),
          text: data.reply || data.message || "I've updated your request safely.",
          dishes: data.dishes || null,
          warning: data.requires_reconfirmation
            ? "High-value order (> ₹2,000): click 'Re-Confirm High-Value Order' to place."
            : data.warning || null,
          preview,
        },
      ]);

      refreshSidebarCounts();
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "assistant",
          tools: ["guardrails_check • Offline fallback"],
          text: `Could not reach ${API_BASE}/api/chat. Check that the backend server is running and try again.`,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleConfirmOrder = async (preview) => {
    const cid = preview.confirmationId;
    if (!cid || cid.startsWith("#CF-")) {
      setPlacedId(cid);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          role: "assistant",
          tools: ["preview_demo ✓"],
          text: `Demo preview (${cid}) cannot be placed on backend. Ask Genie to prepare a real order first.`,
        },
      ]);
      return;
    }

    await sendMessage("confirm order", {
      confirmation_id: cid,
      confirm_high_value: preview.requiresHighValueReconfirmation,
    });
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("access_token");
    localStorage.removeItem("twiggy_user_profile");
    sessionStorage.removeItem(CHAT_STORAGE_KEY);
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
            <Link to="/dashboard" style={navItem}><Home size={17} /><span>Overview</span></Link>
            <Link to="/chat" style={{ ...navItem, ...navItemActive }}>
              <MessageSquare size={17} /><span>Genie Chat</span><span style={navTag}>AI Agent</span>
            </Link>
            <Link to="/restaurants" style={navItem}><UtensilsCrossed size={17} /><span>Restaurants</span></Link>
            <Link to="/cart" style={navItem}><ShoppingCart size={17} /><span>My Cart</span><span style={redBadge}>{cartCount}</span></Link>
            <Link to="/orders" style={navItem}><Package size={17} /><span>My Orders</span><span style={purpleBadge}>{activeOrderCount} Active</span></Link>
            <Link to="/profile" style={navItem}><User size={17} /><span>Profile &amp; Guardrails</span></Link>
            <button onClick={handleLogout} style={{ ...navItem, background: "transparent", border: "none", width: "100%", textAlign: "left", cursor: "pointer" }}>
              <LogOut size={17} /><span>Logout</span>
            </button>
          </nav>
        </div>

        <div style={sidebarFooter}>
          <div style={avatarCircle}>{getInitials(user.name)}</div>
          <div style={{ overflow: "hidden" }}>
            <div style={{ fontSize: "13px", fontWeight: 700, color: "#FFFFFF", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{user.name}</div>
            <div style={{ fontSize: "11px", color: "#A78BFA", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{user.address}</div>
          </div>
        </div>
      </aside>

      <main style={mainArea}>
        <header style={topHeader}>
          <div>
            <h1 style={{ fontSize: "20px", fontWeight: 800, margin: 0, color: "#140B38", display: "flex", alignItems: "center", gap: "8px" }}>
              AI Genie Chat <span style={{ fontSize: "18px" }}>🤖</span>
            </h1>
            <p style={{ fontSize: "12px", color: "#6B7280", margin: "2px 0 0" }}>
              Ask in natural language or voice • Safe ordering guardrails active
            </p>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", justifyContent: "flex-end" }}>
            <span style={{ ...guardPill, background: "#ECFDF5", color: "#047857", borderColor: "#A7F3D0" }}>🌱 {user.diet}</span>
            {user.allergens.map((alg) => (
              <span key={alg} style={{ ...guardPill, background: "#FFF7ED", color: "#C2410C", borderColor: "#FED7AA" }}>🚫 {alg}-Free</span>
            ))}
            <span style={{ ...guardPill, background: "#F5F3FF", color: "#5B21B6", borderColor: "#DDD6FE" }}>💰 Budget: ₹{user.budget}/meal</span>
          </div>
        </header>

        <div style={chatBody}>
          {messages.map((msg) =>
            msg.role === "user" ? (
              <div key={msg.id} style={userMsgRow}>
                <div style={userBubble}>{msg.text}</div>
                <span style={timeText}>{msg.time}</span>
              </div>
            ) : (
              <div key={msg.id} style={botMsgRow}>
                <div style={botAvatar}>
                  <img src="/robopad.png" alt="Genie" style={{ width: "34px", height: "34px", objectFit: "contain" }} />
                </div>

                <div style={botCard}>
                  {msg.tools && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "10px" }}>
                      {msg.tools.map((t, i) => (
                        <span key={i} style={toolChip}><Wrench size={11} /> {t}</span>
                      ))}
                    </div>
                  )}

                  <div style={{ fontSize: "13.5px", color: "#1F2937", lineHeight: 1.5 }}>{msg.text}</div>

                  {msg.dishes && (
                    <div style={dishGrid}>
                      {msg.dishes.map((d, idx) => (
                        <div key={idx} style={dishCard}>
                          <div style={{ fontSize: "13.5px", fontWeight: 800, color: "#140B38", marginBottom: "3px" }}>{d.name}</div>
                          <div style={{ fontSize: "12px", color: "#4B5563", marginBottom: "4px" }}>{d.desc}</div>
                          <div style={{ fontSize: "11.5px", color: "#6B7280", fontWeight: 600 }}>{d.tag}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  {msg.warning && (
                    <div style={warningBanner}>
                      <AlertTriangle size={14} style={{ flexShrink: 0 }} />
                      <span>{msg.warning}</span>
                    </div>
                  )}

                  {msg.footerText && (
                    <div style={{ fontSize: "13px", color: "#1F2937", marginTop: "10px" }}>{msg.footerText}</div>
                  )}

                  {msg.preview && (
                    <div style={previewCard}>
                      <div style={{ fontSize: "13.5px", fontWeight: 800, color: "#1E1B4B", marginBottom: "6px" }}>
                        🧾 Order Preview • {msg.preview.restaurant}
                      </div>
                      {msg.preview.items.map((it, idx) => (
                        <div key={idx} style={{ fontSize: "12.5px", color: "#374151" }}>{it}</div>
                      ))}
                      <div style={{ fontSize: "12.5px", fontWeight: 700, color: "#111827", marginTop: "8px" }}>
                        Subtotal: ₹{msg.preview.subtotal} | Delivery: ₹{msg.preview.delivery} | Total: ₹{msg.preview.total}
                      </div>
                      <div style={{ fontSize: "12px", color: "#4B5563", marginTop: "2px", marginBottom: "12px" }}>
                        Confirmation ID: {msg.preview.confirmationId}
                      </div>

                      <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                        <button
                          onClick={() => handleConfirmOrder(msg.preview)}
                          disabled={placedId === msg.preview.confirmationId || sending}
                          style={{
                            ...confirmBtn,
                            opacity: placedId === msg.preview.confirmationId ? 0.7 : 1,
                          }}
                        >
                          {placedId === msg.preview.confirmationId ? (
                            <><Check size={14} /> Order Placed</>
                          ) : msg.preview.requiresHighValueReconfirmation ? (
                            "Re-Confirm High-Value Order"
                          ) : (
                            "Confirm & Place Order"
                          )}
                        </button>
                        <button onClick={() => navigate("/cart")} style={editCartBtn}>Edit Cart</button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )
          )}

          {sending && (
            <div style={botMsgRow}>
              <div style={botAvatar}>
                <img src="/robopad.png" alt="Genie" style={{ width: "34px", height: "34px", objectFit: "contain" }} />
              </div>
              <div style={{ ...botCard, padding: "12px 16px", color: "#6D28D9", fontWeight: 600, fontSize: "13px" }}>
                Genie is checking safe restaurants &amp; guardrails...
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        <footer style={chatFooter}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            style={inputBar}
          >
            <input
              type="text"
              placeholder={listening ? "Listening... speak your order" : "Ask Twiggy Genie... (e.g. 'Track my active order', 'Add 2 Butter Roti')"}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              style={chatInput}
            />
            {SpeechRecognitionCtor && (
              <button
                type="button"
                onClick={toggleVoiceInput}
                title={listening ? "Stop recording" : "Voice input"}
                style={{
                  ...micBtn,
                  background: listening ? "#DC2626" : "#EDE9FE",
                  color: listening ? "#FFFFFF" : "#5B21B6",
                }}
              >
                {listening ? <MicOff size={16} /> : <Mic size={16} />}
              </button>
            )}
            <button type="submit" disabled={sending} style={sendBtn} title="Send message">
              <Send size={16} />
            </button>
          </form>

          <div style={footerGuardText}>
            <ShieldCheck size={13} color="#6D28D9" />
            <span>
              Guardrails active: {user.diet}
              {user.allergens.length > 0 ? ` • ${user.allergens.map((a) => `${a}-Free`).join(" • ")}` : ""}
              {` • Under ₹${user.budget}`}
            </span>
          </div>
        </footer>
      </main>
    </div>
  );
}

const pageShell = { display: "flex", height: "100vh", width: "100%", background: "#F5F3FF", fontFamily: "'Inter', system-ui, -apple-system, sans-serif", color: "#140B38", overflow: "hidden" };
const sidebar = { width: "240px", minWidth: "240px", background: "linear-gradient(180deg, #1E1348 0%, #2D1B69 100%)", color: "#FFFFFF", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "20px 14px", boxSizing: "border-box" };
const brandBox = { display: "flex", alignItems: "center", gap: "10px", padding: "0 6px 14px" };
const logoIcon = { width: "36px", height: "36px", borderRadius: "10px", background: "linear-gradient(135deg, #7C3AED 0%, #5B21B6 100%)", display: "flex", alignItems: "center", justifyContent: "center" };
const mcpStatus = { display: "flex", alignItems: "center", gap: "8px", background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "10px", padding: "8px 12px", fontSize: "11.5px", color: "#E9D5FF", fontWeight: 600 };
const greenDot = { width: "8px", height: "8px", borderRadius: "50%", background: "#22C55E", animation: "pulseDot 2s infinite" };
const navItem = { display: "flex", alignItems: "center", gap: "10px", padding: "10px 12px", borderRadius: "10px", color: "#DDD6FE", textDecoration: "none", fontSize: "13px", fontWeight: 600 };
const navItemActive = { background: "linear-gradient(90deg, #6D28D9 0%, #7C3AED 100%)", color: "#FFFFFF", boxShadow: "0 6px 16px rgba(109, 40, 217, 0.35)" };
const navTag = { marginLeft: "auto", fontSize: "9.5px", fontWeight: 700, background: "rgba(167, 139, 250, 0.25)", color: "#E9D5FF", padding: "2px 7px", borderRadius: "999px" };
const redBadge = { marginLeft: "auto", fontSize: "10.5px", fontWeight: 700, background: "#EF4444", color: "#FFFFFF", padding: "1px 7px", borderRadius: "999px" };
const purpleBadge = { marginLeft: "auto", fontSize: "9.5px", fontWeight: 700, background: "#4C1D95", color: "#DDD6FE", padding: "2px 7px", borderRadius: "999px" };
const sidebarFooter = { display: "flex", alignItems: "center", gap: "10px", padding: "12px 8px 0", borderTop: "1px solid rgba(255,255,255,0.12)" };
const avatarCircle = { width: "34px", height: "34px", borderRadius: "50%", background: "#EDE9FE", color: "#4C1D95", fontSize: "12px", fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 };
const mainArea = { flex: 1, display: "flex", flexDirection: "column", minWidth: 0, height: "100vh" };
const topHeader = { background: "#FFFFFF", padding: "14px 28px", borderBottom: "1px solid #EDE9FE", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px", flexWrap: "wrap", flexShrink: 0 };
const guardPill = { display: "inline-flex", alignItems: "center", gap: "5px", padding: "5px 11px", borderRadius: "999px", fontSize: "11.5px", fontWeight: 700, border: "1px solid" };
const chatBody = { flex: 1, overflowY: "auto", padding: "22px 28px", display: "flex", flexDirection: "column", gap: "18px" };
const userMsgRow = { display: "flex", flexDirection: "column", alignItems: "flex-end" };
const userBubble = { background: "linear-gradient(90deg, #5B21B6 0%, #7C3AED 100%)", color: "#FFFFFF", padding: "10px 18px", borderRadius: "16px 16px 4px 16px", fontSize: "13px", fontWeight: 600, maxWidth: "70%", boxShadow: "0 6px 14px rgba(109, 40, 217, 0.2)" };
const timeText = { fontSize: "10.5px", color: "#6B7280", marginTop: "4px" };
const botMsgRow = { display: "flex", alignItems: "flex-start", gap: "12px", maxWidth: "900px" };
const botAvatar = { width: "40px", height: "40px", borderRadius: "50%", background: "#FFFFFF", border: "1px solid #DDD6FE", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, boxShadow: "0 4px 10px rgba(76, 29, 149, 0.1)" };
const botCard = { flex: 1, background: "#F5F3FF", border: "1px solid #DDD6FE", borderRadius: "4px 18px 18px 18px", padding: "16px 18px", boxShadow: "0 6px 18px rgba(76, 29, 149, 0.05)" };
const toolChip = { display: "inline-flex", alignItems: "center", gap: "5px", background: "#FFFFFF", border: "1px solid #DDD6FE", color: "#4C1D95", fontSize: "11px", fontWeight: 600, padding: "4px 10px", borderRadius: "999px" };
const dishGrid = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginTop: "12px" };
const dishCard = { background: "#FFFFFF", border: "1px solid #E5E7EB", borderRadius: "12px", padding: "12px 14px" };
const warningBanner = { display: "flex", alignItems: "center", gap: "8px", marginTop: "12px", background: "#FFFBEB", border: "1px solid #FDE68A", color: "#92400E", fontSize: "12px", fontWeight: 600, padding: "8px 12px", borderRadius: "10px" };
const previewCard = { marginTop: "12px", background: "#FFFFFF", border: "1px solid #DDD6FE", borderRadius: "14px", padding: "14px 16px" };
const confirmBtn = { display: "inline-flex", alignItems: "center", gap: "6px", background: "linear-gradient(90deg, #5B21B6 0%, #7C3AED 100%)", color: "#FFFFFF", border: "none", borderRadius: "9px", padding: "9px 16px", fontSize: "12.5px", fontWeight: 700, cursor: "pointer" };
const editCartBtn = { background: "#FFFFFF", color: "#374151", border: "1px solid #D1D5DB", borderRadius: "9px", padding: "9px 16px", fontSize: "12.5px", fontWeight: 600, cursor: "pointer" };
const chatFooter = { background: "#FFFFFF", borderTop: "1px solid #EDE9FE", padding: "12px 28px 14px", flexShrink: 0 };
const inputBar = { display: "flex", alignItems: "center", background: "#F9FAFB", border: "1px solid #DDD6FE", borderRadius: "999px", padding: "4px 6px 4px 18px", gap: "6px" };
const chatInput = { flex: 1, border: "none", outline: "none", background: "transparent", fontSize: "13px", color: "#140B38", padding: "8px 0" };
const micBtn = { width: "36px", height: "36px", borderRadius: "50%", border: "none", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0 };
const sendBtn = { width: "36px", height: "36px", borderRadius: "50%", border: "none", background: "linear-gradient(135deg, #5B21B6 0%, #7C3AED 100%)", color: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0 };
const footerGuardText = { display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", fontSize: "11px", color: "#6B7280", marginTop: "8px" };