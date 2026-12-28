import { Navigate, Route, Routes, NavLink, useNavigate } from "react-router-dom";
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

const NAV: Record<Role, { to: string; label: string; icon: string }[]> = {
  PATIENT: [
    { to: "/", label: "الرئيسية", icon: "✦" },
    { to: "/book", label: "حجز موعد", icon: "🗓" },
    { to: "/appointments", label: "مواعيدي", icon: "☑" },
  ],
  DOCTOR: [{ to: "/doctor", label: "بوابة اليوم", icon: "🩺" }],
  SECRETARY: [{ to: "/queue", label: "طابور اليوم", icon: "📋" }],
  ADMIN: [
    { to: "/admin", label: "لوحة الإدارة", icon: "▦" },
    { to: "/admin/departments", label: "الأقسام والخدمات", icon: "🗂" },
    { to: "/admin/doctors", label: "الأطباء والموظفون", icon: "🩺" },
    { to: "/admin/offers", label: "العروض والباقات", icon: "🎁" },
    { to: "/admin/appointments", label: "المواعيد", icon: "🗓" },
    { to: "/admin/patients", label: "المرضى", icon: "👤" },
    { to: "/admin/reports", label: "التقارير", icon: "📊" },
    { to: "/admin/settings", label: "الإعدادات", icon: "⚙" },
  ],
};

const ROLE_LABEL: Record<Role, string> = {
  PATIENT: "مريضة",
  DOCTOR: "طبيب",
  SECRETARY: "سكرتيرة",
  ADMIN: "مدير النظام",
};

export function App() {
  const store = useStore();
  const navigate = useNavigate();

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
  // A patient account never reaches a staff screen, even by typing the URL.
  const staffOnly = (el: React.ReactNode) => (store.actor!.role === "PATIENT" ? <Navigate to="/appointments" replace /> : el);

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
            <span aria-hidden>{item.icon}</span>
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
        <div className="page-logo">
          <img src={`${import.meta.env.BASE_URL}logo.png`} alt="Candles Clinics" />
          <span>Candles Clinics</span>
        </div>
        <Routes>
          <Route path="/" element={store.actor.role === "PATIENT" ? <Home /> : <Navigate to={nav[0].to} />} />
          <Route path="/book" element={<Book />} />
          <Route path="/ticket/:code" element={<Ticket />} />
          <Route path="/appointments" element={<MyAppointments />} />
          <Route path="/doctor" element={staffOnly(<DoctorPortal />)} />
          <Route path="/queue" element={staffOnly(<Queue />)} />
          <Route path="/admin" element={staffOnly(<AdminDashboard />)} />
          <Route path="/admin/departments" element={staffOnly(<AdminDepartments />)} />
          <Route path="/admin/departments/:id" element={staffOnly(<AdminDepartmentDetail />)} />
          <Route path="/admin/services" element={staffOnly(<AdminServices />)} />
          <Route path="/admin/themes" element={staffOnly(<AdminThemes />)} />
          <Route path="/admin/doctors" element={staffOnly(<AdminDoctors />)} />
          <Route path="/admin/offers" element={staffOnly(<AdminOffers />)} />
          <Route path="/admin/appointments" element={staffOnly(<AdminAppointments />)} />
          <Route path="/admin/patients" element={staffOnly(<AdminPatients />)} />
          <Route path="/admin/reports" element={staffOnly(<AdminReports />)} />
          <Route path="/admin/settings" element={staffOnly(<AdminSettings />)} />
          <Route path="*" element={<Navigate to={nav[0].to} />} />
        </Routes>
      </main>
      {store.toast ? <div className="toast"><span aria-hidden>✓</span> {store.toast}</div> : null}
    </div>
  );
}
