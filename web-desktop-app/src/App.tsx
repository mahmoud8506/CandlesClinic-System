import { Navigate, Route, Routes, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useStore } from "./store";
import type { Role } from "../../core/src";
import Login from "./pages/Login";
import Home from "./pages/Home";
import Book from "./pages/Book";
import Ticket from "./pages/Ticket";
import MyAppointments from "./pages/MyAppointments";
import DoctorPortal from "./pages/DoctorPortal";
import Queue from "./pages/Queue";
import AdminDashboard from "./pages/AdminDashboard";
import AdminDepartments from "./pages/AdminDepartments";
import AdminDepartmentDetail from "./pages/AdminDepartmentDetail";
import AdminServices from "./pages/AdminServices";
import AdminThemes from "./pages/AdminThemes";
import AdminDoctors from "./pages/AdminDoctors";
import AdminOffers from "./pages/AdminOffers";
import AdminAppointments from "./pages/AdminAppointments";
import AdminReports from "./pages/AdminReports";
import AdminSettings from "./pages/AdminSettings";
import AdminPatients from "./pages/AdminPatients";
import Landing from "./pages/Landing";

/** Pastel rounded-square line icons, one set for every screen. */
const ICONS: Record<string, string> = {
  home: "M3 10.5 12 3l9 7.5M5.5 9.5V20h13V9.5",
  calendar: "M4 6.5h16v13H4zM8 3v4M16 3v4M4 11h16",
  check: "M4 6h16v14H4zM8 3v3M16 3v3M8.5 13.5l2.5 2.5 4.5-5",
  stethoscope: "M6 3v6a4 4 0 0 0 8 0V3M10 15a4 4 0 1 0 8 0v-2M18 9v4",
  list: "M4 6h16M4 12h16M4 18h10",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  folder: "M3 7h6l2 2h10v10H3z",
  gift: "M4 11h16v9H4zM3 8h18v3H3zM12 8v12M8.5 8a2.5 2.5 0 1 1 3.5-2.3A2.5 2.5 0 1 1 15.5 8",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 21c0-4 3.4-6 7.5-6s7.5 2 7.5 6",
  chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  gear: "M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM19 12l2-1-2-4-2 .8-2.2-1.3L14.4 4h-4.8l-.4 2.5L7 7.8 5 7 3 11l2 1v2l-2 1 2 4 2-.8 2.2 1.3.4 2.5h4.8l.4-2.5L17 16.2l2 .8 2-4-2-1z",
};

const NAV: Record<Role, { to: string; label: string; icon: string }[]> = {
  PATIENT: [
    { to: "/", label: "الرئيسية", icon: "home" },
    { to: "/book", label: "حجز موعد", icon: "calendar" },
    { to: "/appointments", label: "مواعيدي", icon: "check" },
  ],
  DOCTOR: [{ to: "/doctor", label: "بوابة اليوم", icon: "stethoscope" }],
  SECRETARY: [{ to: "/queue", label: "طابور اليوم", icon: "list" }],
  ADMIN: [
    { to: "/admin", label: "لوحة الإدارة", icon: "grid" },
    { to: "/admin/departments", label: "الأقسام والخدمات", icon: "folder" },
    { to: "/admin/doctors", label: "الأطباء والموظفون", icon: "stethoscope" },
    { to: "/admin/offers", label: "العروض والباقات", icon: "gift" },
    { to: "/admin/appointments", label: "المواعيد", icon: "calendar" },
    { to: "/admin/patients", label: "المرضى", icon: "user" },
    { to: "/admin/reports", label: "التقارير", icon: "chart" },
    { to: "/admin/settings", label: "الإعدادات", icon: "gear" },
  ],
};

function NavIcon({ name }: { name: string }) {
  return (
    <span className="nav-ico" aria-hidden>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
        strokeLinecap="round" strokeLinejoin="round">
        <path d={ICONS[name] ?? ICONS.grid} />
      </svg>
    </span>
  );
}

const ROLE_LABEL: Record<Role, string> = {
  PATIENT: "مريضة",
  DOCTOR: "طبيب",
  SECRETARY: "سكرتيرة",
  ADMIN: "مدير النظام",
};

export function App() {
  const store = useStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  if (!store.actor) {
    // The public landing page is what a visitor sees first; the role screen for
    // staff lives behind «دخول الموظفين».
    return (
      <Routes>
        <Route path="/staff" element={<Login />} />
        {/* A visitor books without an account; the card and the ticket stay public. */}
        <Route path="/book" element={<Book />} />
        <Route path="/ticket/:code" element={<Ticket />} />
        <Route path="*" element={<Landing />} />
      </Routes>
    );
  }

  const nav = NAV[store.actor.role];
  // Every screen has the roles that may open it. A URL typed by hand gets the
  // same answer as the menu: you land on your own first screen instead.
  const allow = (roles: Role[], el: React.ReactNode) =>
    (roles.includes(store.actor!.role) ? el : <Navigate to={nav[0].to} replace />);
  const adminOnly = (el: React.ReactNode) => allow(["ADMIN"], el);

  return (
    <div className="app">
      <aside className="side">
        <div className="brand">
          <div className="brand-mark"><img src={`${import.meta.env.BASE_URL}logo.png`} alt="" /></div>
          <div>
            <b>{store.rules.clinic.nameAr}</b>
            <span>{store.rules.clinic.nameEn}</span>
          </div>
        </div>
        {nav.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === "/admin"} className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}>
            <NavIcon name={item.icon} />
            {item.label}
          </NavLink>
        ))}
        <div className="side-foot">
          <div className="t">الدور الحالي</div>
          <div className="v">{ROLE_LABEL[store.actor.role]} · {store.actor.displayNameAr}</div>
          <div className="tiny" style={{ marginTop: 6 }}>{store.cloud.label}</div>
          <button className="btn sm ghost" style={{ marginTop: 9, width: "100%" }} onClick={() => { store.logout(); navigate("/"); }}>
            تسجيل الخروج
          </button>
        </div>
      </aside>
      <main className="main">
        {/* The clinic logo sits on top of every screen, per the agreed look. */}
        {pathname === "/admin" || pathname === "/" ? null : (
          <div className="occasion-banner" aria-hidden>
            <span>FIND YOUR INNER GLOW</span>
          </div>
        )}
        <div className="page-logo">
          <img src={`${import.meta.env.BASE_URL}logo.png`} alt="Candles Clinics" />
          <span>Candles Clinics</span>
        </div>
        <Routes>
          <Route path="/" element={store.actor.role === "PATIENT" ? <Home /> : <Navigate to={nav[0].to} />} />
          <Route path="/book" element={<Book />} />
          <Route path="/ticket/:code" element={<Ticket />} />
          <Route path="/appointments" element={<MyAppointments />} />
          <Route path="/doctor" element={allow(["DOCTOR", "ADMIN"], <DoctorPortal />)} />
          <Route path="/queue" element={allow(["SECRETARY", "ADMIN"], <Queue />)} />
          <Route path="/admin" element={adminOnly(<AdminDashboard />)} />
          <Route path="/admin/departments" element={adminOnly(<AdminDepartments />)} />
          <Route path="/admin/departments/:id" element={adminOnly(<AdminDepartmentDetail />)} />
          <Route path="/admin/services" element={adminOnly(<AdminServices />)} />
          <Route path="/admin/themes" element={adminOnly(<AdminThemes />)} />
          <Route path="/admin/doctors" element={adminOnly(<AdminDoctors />)} />
          <Route path="/admin/offers" element={adminOnly(<AdminOffers />)} />
          <Route path="/admin/appointments" element={adminOnly(<AdminAppointments />)} />
          <Route path="/admin/patients" element={adminOnly(<AdminPatients />)} />
          <Route path="/admin/reports" element={adminOnly(<AdminReports />)} />
          <Route path="/admin/settings" element={adminOnly(<AdminSettings />)} />
          <Route path="*" element={<Navigate to={nav[0].to} />} />
        </Routes>
      </main>
      {store.toast ? <div className="toast"><span aria-hidden>✓</span> {store.toast}</div> : null}
    </div>
  );
}
