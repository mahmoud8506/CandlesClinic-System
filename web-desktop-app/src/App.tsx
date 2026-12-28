import { Navigate, Route, Routes, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useStore } from "./store";
import { NavIcon } from "./components/Icon";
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
import Doctors from "./pages/Doctors";
import DoctorProfilePage from "./pages/DoctorProfile";
import ServiceDetails from "./pages/ServiceDetails";
import OfferDetails from "./pages/OfferDetails";
import OfferBooking from "./pages/OfferBooking";
import MyPackages from "./pages/MyPackages";
import Account from "./pages/Account";
import Support from "./pages/Support";

const NAV: Record<Role, { to: string; label: string; icon: string }[]> = {
  PATIENT: [
    { to: "/", label: "الرئيسية", icon: "home" },
    { to: "/appointments", label: "مواعيدي", icon: "check" },
    { to: "/packages", label: "باقاتي", icon: "gift" },
    { to: "/doctors", label: "الأطباء", icon: "stethoscope" },
    { to: "/account", label: "الملف الطبي", icon: "user" },
    { to: "/support", label: "الدعم والمساعدة", icon: "list" },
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
          <div className="brand-mark"><img src={`${import.meta.env.BASE_URL}logo-mark.png`} alt="" /></div>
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
        </div>
        <Routes>
          <Route path="/" element={store.actor.role === "PATIENT" ? <Home /> : <Navigate to={nav[0].to} />} />
          <Route path="/book" element={<Book />} />
          <Route path="/ticket/:code" element={<Ticket />} />
          <Route path="/appointments" element={<MyAppointments />} />
          <Route path="/doctors" element={<Doctors />} />
          <Route path="/doctors/:id" element={<DoctorProfilePage />} />
          <Route path="/service/:id" element={<ServiceDetails />} />
          <Route path="/offers/:id" element={<OfferDetails />} />
          <Route path="/offers/:id/book" element={<OfferBooking />} />
          <Route path="/packages" element={<MyPackages />} />
          <Route path="/account" element={<Account />} />
          <Route path="/support" element={<Support />} />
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
      <nav className="tabbar" aria-label="التنقل">
        {(store.actor.role === "PATIENT" ? nav.slice(0, 5) : nav.slice(0, 4)).map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === "/admin"} className={({ isActive }) => (isActive ? "active" : "")}>
            <span className="tab-ico"><NavIcon name={item.icon} /></span>
            {item.label}
          </NavLink>
        ))}
      </nav>
      {store.toast ? <div className="toast"><span aria-hidden>✓</span> {store.toast}</div> : null}
    </div>
  );
}
