import React from "react";
import { Link } from "react-router-dom";
import { Sparkles, ShieldCheck, Clock, ArrowRight } from "lucide-react";

const BG_DOODLES = [
  { icon: "🍜", top: "14%", left: "6%", size: "26px", delay: "0s", dur: "5.2s", opacity: 0.22 },
  { icon: "💜", top: "22%", left: "19%", size: "16px", delay: "0.8s", dur: "4.4s", opacity: 0.28 },
  { icon: "🍕", top: "68%", left: "5%", size: "24px", delay: "0.4s", dur: "5.8s", opacity: 0.2 },
  { icon: "🥣", top: "80%", left: "22%", size: "22px", delay: "1.2s", dur: "5s", opacity: 0.2 },
  { icon: "🥟", top: "38%", left: "38%", size: "20px", delay: "0.6s", dur: "6s", opacity: 0.16 },
  { icon: "♡", top: "18%", left: "44%", size: "20px", delay: "1.5s", dur: "4.6s", opacity: 0.25 },
  { icon: "🍟", top: "76%", left: "40%", size: "22px", delay: "0.2s", dur: "5.4s", opacity: 0.18 },
  { icon: "🌮", top: "15%", left: "58%", size: "22px", delay: "1s", dur: "5.6s", opacity: 0.18 },
  { icon: "🍩", top: "8%", left: "78%", size: "24px", delay: "0.5s", dur: "5.2s", opacity: 0.18 },
  { icon: "🍲", top: "62%", left: "52%", size: "22px", delay: "1.4s", dur: "5.5s", opacity: 0.16 },
  { icon: "💜", top: "48%", left: "49%", size: "16px", delay: "0.9s", dur: "4.2s", opacity: 0.22 },
  { icon: "🧁", top: "28%", right: "4%", size: "22px", delay: "1.1s", dur: "5.1s", opacity: 0.18 },
];

export default function Landing() {
  return (
    <div style={page}>
      <style>{`
        @keyframes floatY {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }
        @keyframes floatDoodle {
          0%, 100% { transform: translateY(0px) rotate(-4deg); }
          50% { transform: translateY(-14px) rotate(6deg); }
        }
        @keyframes pulseHeart {
          0%, 100% { transform: scale(1) rotate(-8deg); opacity: 0.72; }
          50% { transform: scale(1.22) rotate(6deg); opacity: 1; }
        }
        @keyframes twinkle {
          0%, 100% { opacity: 0.25; transform: scale(0.85); }
          50% { opacity: 1; transform: scale(1.2); }
        }
      `}</style>

      <div style={doodleLayer}>
        {BG_DOODLES.map((d, i) => (
          <span
            key={i}
            style={{
              position: "absolute",
              top: d.top,
              left: d.left,
              right: d.right,
              fontSize: d.size,
              opacity: d.opacity,
              color: "#9333EA",
              animation: `floatDoodle ${d.dur} ease-in-out infinite ${d.delay}`,
              userSelect: "none",
              pointerEvents: "none",
            }}
          >
            {d.icon}
          </span>
        ))}
      </div>

      <header style={header}>
        <Link to="/" style={logoLink}>
          <svg width="34" height="34" viewBox="0 0 36 36" fill="none">
            <path
              d="M11 5v9a3 3 0 0 1-3 3h-1v14H5V17H4a3 3 0 0 1-3-3V5h2v7h2V5h2v7h2V5h2Z"
              fill="#6D28D9"
              transform="translate(4 0)"
            />
            <path
              d="M25 5c3.3 0 6 3.1 6 7 0 2.9-1.5 5.4-3.7 6.4V31h-4.6V18.4C20.5 17.4 19 14.9 19 12c0-3.9 2.7-7 6-7Z"
              fill="#7C3AED"
            />
          </svg>
          <span style={brandText}>Twiggy Genie</span>
        </Link>

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <Link to="/login" style={loginBtn}>
            Login
          </Link>
          <Link to="/register" style={signupBtn}>
            Sign Up
          </Link>
        </div>
      </header>

      <main style={hero}>
        <div style={heroLeft}>
          <h1 style={headline}>
            Order Food
            <br />
            from any AI Assistant
            <br />
            with <span style={highlightText}>Twiggy Genie!</span>
          </h1>

          <p style={subtext}>
            Just say what you crave – our AI Genie
            <br />
            handles the rest, safely and smartly!
          </p>

          <div style={pillsRow}>
            <div style={featurePill}>
              <div style={{ ...pillIcon, background: "#F3E8FF", color: "#7C3AED" }}>
                <Sparkles size={18} />
              </div>
              <span style={pillText}>
                Smart AI
                <br />
                Recommendations
              </span>
            </div>

            <div style={featurePill}>
              <div style={{ ...pillIcon, background: "#ECFDF5", color: "#059669" }}>
                <ShieldCheck size={18} />
              </div>
              <span style={pillText}>
                Diet &amp; Allergen
                <br />
                Safe
              </span>
            </div>

            <div style={featurePill}>
              <div style={{ ...pillIcon, background: "#EFF6FF", color: "#2563EB" }}>
                <Clock size={18} />
              </div>
              <span style={pillText}>
                Real-Time
                <br />
                Tracking
              </span>
            </div>
          </div>

          <Link to="/register" style={ctaBtn}>
            Get Started <ArrowRight size={18} />
          </Link>
        </div>

        <div style={heroRight}>
          <div style={glowCircle} />

          <span
            style={{
              position: "absolute",
              top: "12%",
              left: "12%",
              fontSize: "26px",
              animation: "pulseHeart 2.4s ease-in-out infinite",
              zIndex: 4,
            }}
          >
            💜
          </span>
          <span
            style={{
              position: "absolute",
              top: "4%",
              left: "24%",
              fontSize: "18px",
              animation: "pulseHeart 2s ease-in-out infinite 0.5s",
              zIndex: 4,
            }}
          >
            💜
          </span>
          <span
            style={{
              position: "absolute",
              top: "36%",
              right: "2%",
              fontSize: "22px",
              color: "#A855F7",
              animation: "pulseHeart 2.6s ease-in-out infinite 0.8s",
              zIndex: 4,
            }}
          >
            ♡
          </span>

          <span
            style={{
              position: "absolute",
              top: "26%",
              left: "4%",
              fontSize: "20px",
              color: "#C084FC",
              animation: "twinkle 2.2s ease-in-out infinite",
              zIndex: 3,
            }}
          >
            ✦
          </span>
          <span
            style={{
              position: "absolute",
              bottom: "36%",
              right: "10%",
              fontSize: "22px",
              color: "#A855F7",
              animation: "twinkle 2.5s ease-in-out infinite 0.6s",
              zIndex: 3,
            }}
          >
            ✦
          </span>

          <img
            src="/robot.png"
            alt="Twiggy Genie Robot Chef"
            style={{
              position: "relative",
              width: "820px",
              maxWidth: "none",
              height: "auto",
              objectFit: "contain",
              zIndex: 3,
              marginBottom: "-90px",
              marginRight: "-90px",
              animation: "floatY 3.2s ease-in-out infinite",
              filter: "drop-shadow(0 18px 28px rgba(91, 33, 182, 0.2))",
            }}
          />
        </div>
      </main>

      <svg
        viewBox="0 0 1440 160"
        preserveAspectRatio="none"
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          width: "100%",
          height: "125px",
          zIndex: 1,
          pointerEvents: "none",
        }}
      >
        <path
          fill="#C4B5FD"
          fillOpacity="0.45"
          d="M0,96L60,101.3C120,107,240,117,360,106.7C480,96,600,64,720,69.3C840,75,960,117,1080,122.7C1200,128,1320,96,1380,80L1440,64L1440,160L0,160Z"
        />
        <path
          fill="#7C3AED"
          fillOpacity="0.88"
          d="M0,128L60,122.7C120,117,240,107,360,112C480,117,600,139,720,133.3C840,128,960,96,1080,85.3C1200,75,1320,85,1380,90.7L1440,96L1440,160L0,160Z"
        />
      </svg>
    </div>
  );
}

const page = {
  position: "relative",
  minHeight: "100vh",
  width: "100%",
  overflow: "hidden",
  background: "linear-gradient(135deg, #FBF9FF 0%, #F2EBFF 52%, #E8DCFF 100%)",
  fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
  color: "#140B38",
  display: "flex",
  flexDirection: "column",
};

const doodleLayer = {
  position: "fixed",
  inset: 0,
  zIndex: 2,
  pointerEvents: "none",
  overflow: "hidden",
};

const header = {
  position: "relative",
  zIndex: 10,
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  padding: "22px 56px",
};

const logoLink = {
  display: "flex",
  alignItems: "center",
  gap: "10px",
  textDecoration: "none",
};

const brandText = {
  fontSize: "24px",
  fontWeight: 800,
  color: "#4C1D95",
  letterSpacing: "-0.02em",
};

const loginBtn = {
  padding: "9px 22px",
  borderRadius: "10px",
  border: "1.5px solid #C4B5FD",
  background: "rgba(255, 255, 255, 0.75)",
  color: "#4C1D95",
  fontSize: "14px",
  fontWeight: 700,
  textDecoration: "none",
};

const signupBtn = {
  padding: "10px 22px",
  borderRadius: "10px",
  background: "linear-gradient(90deg, #6D28D9 0%, #7C3AED 100%)",
  color: "#FFFFFF",
  fontSize: "14px",
  fontWeight: 700,
  textDecoration: "none",
  boxShadow: "0 8px 20px rgba(109, 40, 217, 0.28)",
};

const hero = {
  position: "relative",
  zIndex: 10,
  flex: 1,
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  maxWidth: "1280px",
  width: "100%",
  margin: "0 auto",
  padding: "10px 48px 80px",
  gap: "24px",
  boxSizing: "border-box",
};

const heroLeft = {
  flex: "1",
  maxWidth: "560px",
};

const headline = {
  fontSize: "52px",
  fontWeight: 800,
  lineHeight: 1.12,
  letterSpacing: "-0.03em",
  margin: "0 0 18px",
  color: "#160C3D",
};

const highlightText = {
  background: "linear-gradient(90deg, #6D28D9 0%, #8B5CF6 100%)",
  WebkitBackgroundClip: "text",
  WebkitTextFillColor: "transparent",
};

const subtext = {
  fontSize: "18px",
  lineHeight: 1.55,
  color: "#4B4466",
  margin: "0 0 28px",
  fontWeight: 500,
};

const pillsRow = {
  display: "flex",
  flexWrap: "wrap",
  gap: "12px",
  marginBottom: "32px",
};

const featurePill = {
  display: "flex",
  alignItems: "center",
  gap: "10px",
  background: "rgba(255, 255, 255, 0.78)",
  backdropFilter: "blur(10px)",
  border: "1px solid rgba(221, 214, 254, 0.9)",
  borderRadius: "14px",
  padding: "10px 14px",
  boxShadow: "0 8px 22px rgba(76, 29, 149, 0.06)",
};

const pillIcon = {
  width: "34px",
  height: "34px",
  borderRadius: "10px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
};

const pillText = {
  fontSize: "12px",
  fontWeight: 700,
  color: "#1E1B4B",
  lineHeight: 1.25,
};

const ctaBtn = {
  display: "inline-flex",
  alignItems: "center",
  gap: "10px",
  padding: "14px 32px",
  borderRadius: "999px",
  background: "linear-gradient(90deg, #6D28D9 0%, #7C3AED 100%)",
  color: "#FFFFFF",
  fontSize: "16px",
  fontWeight: 700,
  textDecoration: "none",
  boxShadow: "0 12px 26px rgba(109, 40, 217, 0.35)",
};

const heroRight = {
  position: "relative",
  flex: "1.05",
  minWidth: "500px",
  minHeight: "480px",
  display: "flex",
  alignItems: "flex-end",
  justifyContent: "center",
};

const glowCircle = {
  position: "absolute",
  width: "460px",
  height: "460px",
  borderRadius: "50%",
  bottom: "20px",
  background:
    "radial-gradient(circle, rgba(167, 139, 250, 0.38) 0%, rgba(196, 181, 253, 0) 70%)",
  zIndex: 1,
};