import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./campus.css";

export function useStored(key, start) {
  const [value, setValue] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) ?? start; } catch { return start; }
  });
  useEffect(() => { localStorage.setItem(key, JSON.stringify(value)); }, [key, value]);
  return [value, setValue];
}

export function Greeting({ name }) {
  const h = new Date().getHours();
  const part = h < 12 ? "morning" : h < 17 ? "afternoon" : "evening";
  const date = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return <div className="es-hero"><h1>Good {part}, {name}!</h1><p>{date}</p></div>;
}

// role: "student" | "teacher" | "admin"
export function NoticeBar({ role }) {
  const [notices] = useStored("es-notices", []);
  const to = `/${role}/notices`;
  return (
    <div className="es-bar">
      <Link to={to} className="es-btn">Notices</Link>
      <div className="es-track">
        {notices.length
          ? <div className="es-run">{notices.map(n => <Link key={n.id} to={to}>{n.title}</Link>)}</div>
          : "No notices yet."}
      </div>
    </div>
  );
}

// Put once in your layout. user = { name, department, role }
export function SettingsBulb({ user }) {
  const [open, setOpen] = useState(false);
  const [profile, setProfile] = useState(false);
  const [s, setS] = useStored("es-settings", { theme: "light", motion: "on", cursor: "on", text: "normal" });
  const navigate = useNavigate();
  useEffect(() => { Object.assign(document.documentElement.dataset, s); }, [s]);
  const flip = (k, a, b) => setS({ ...s, [k]: s[k] === a ? b : a });
  const logout = () => {
    const keep = ["faceId", "edusync_id_photo", "edusync_lectures", "es-notices", "es-admin-tt", "es-settings"].map(k => [k, localStorage.getItem(k)]);
    localStorage.clear();
    keep.forEach(([k, v]) => v && localStorage.setItem(k, v));
    navigate("/login");
  };
  const bubbles = [
    ["#6C4DFF", s.theme === "dark" ? "Night" : "Day", "Theme", () => flip("theme", "light", "dark")],
    ["#FF6B6B", s.motion, "Animation", () => flip("motion", "on", "off")],
    ["#27D3C3", s.cursor, "Buddy", () => flip("cursor", "on", "off")],
    ["#C6F432", s.text === "big" ? "Big" : "Aa", "Text size", () => flip("text", "normal", "big")],
    ["#FFC83D", "Me", "Profile", () => setProfile(!profile)],
    ["#FF9EDB", "Bye", "Log out", logout],
  ];
  return (
    <div className={`es-lamp ${open ? "lit" : ""}`}>
      <button className="es-pull" onClick={() => { setOpen(!open); setProfile(false); }} aria-label="Settings" aria-expanded={open}>
        <svg width="80" height="120" viewBox="0 0 80 120">
          <path d="M40 0V46" stroke="#6C4DFF" strokeWidth="4" strokeDasharray="7 3" />
          <g className="es-rays" stroke="#FFC83D" strokeWidth="4" strokeLinecap="round">
            <path d="M8 80H2M72 80H78M16 57L11 52M64 57L69 52M16 103L11 108M64 103L69 108M40 112V118" />
          </g>
          <rect x="29" y="44" width="22" height="16" rx="4" fill="#FF6B6B" stroke="#1B1340" strokeWidth="3" />
          <path className="es-glass" d="M31 60C31 66 18 69 18 83a22 22 0 0 0 44 0C62 69 49 66 49 60Z" stroke="#1B1340" strokeWidth="3" />
          <path d="M33 62L36 82L40 76L44 82L47 62" fill="none" stroke="#1B1340" strokeWidth="2.5" />
          <circle cx="30" cy="80" r="4" fill="#fff" />
        </svg>
      </button>
      {open && (
        <div className="es-bubbles">
          {bubbles.map(([color, big, label, act], i) => (
            <button key={label} className="es-bubble" onClick={act} style={{ background: color, animationDelay: `${i * 0.07}s` }}>
              <b>{big}</b><small>{label}</small>
            </button>
          ))}
          {profile && (
            <div className="es-card es-who">
              <b>{user?.name}</b><br />Department: {user?.department || "Not set"}<br />Access: {user?.role}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
