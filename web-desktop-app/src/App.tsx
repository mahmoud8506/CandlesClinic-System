import { useEffect } from "react";
import { Navigate, Route, Routes, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useStore } from "./store";
import { NavIcon } from "./components/Icon";
import { toArabicDigits } from "../../core/src";
import type { Role } from "../../core/src";
import Login from "./pages/Login";
import Home from "./pages/Home";
import Book from "./pages/Book";
import Ticket from "./pages/Ticket";
import MyAppointments from "./pages/MyAppointments";
import DoctorPortal from "./pages/DoctorPortal";
import DoctorSchedule from "./pages/DoctorSchedule";
import Notifications from "./pages/Notifications";
import Reminders from "./pages/Reminders";
import Queue from "./pages/Queue";
import Waitlist from "./pages/Waitlist";
import Upcoming from "./pages/Upcoming";
import Revenue from "./pages/Revenue";
import AdminDashboard from "./pages/AdminDashboard";
import AdminDepartments from "./pages/AdminDepartments";
import AdminDepartmentDetail from "./pages/AdminDepartmentDetail";
import AdminServices from "./pages/AdminServices";
import AdminThemes from "./pages/AdminThemes";
import AdminDoctors from "./pages/AdminDoctors";
import AdminOffers from "./pages/AdminOffers";
import AdminHomeImages from "./pages/AdminHomeImages";
import AdminPublishOffer from "./pages/AdminPublishOffer";
import AdminAppointments from "./pages/AdminAppointments";
import AdminReports from "./pages/AdminReports";
import AdminLog from "./pages/AdminLog";
import AdminStock from "./pages/AdminStock";
import AdminSettings from "./pages/AdminSettings";
import AdminPatients from "./pages/AdminPatients";
import Landing from "./pages/Landing";
import Register from "./pages/Register";
import MyFile from "./pages/MyFile";
import Department from "./pages/Department";
import DoctorAccount from "./pages/DoctorAccount";
import MoreMenu from "./pages/MoreMenu";
import { NAV } from "./nav";
import Doctors from "./pages/Doctors";
import DoctorProfilePage from "./pages/DoctorProfile";
import ServiceDetails from "./pages/ServiceDetails";
import OfferDetails from "./pages/OfferDetails";
import OfferBooking from "./pages/OfferBooking";
import MyPackages from "./pages/MyPackages";
import Account from "./pages/Account";
import Support from "./pages/Support";



/** Which bar item a screen belongs to, so a sub-screen keeps its section lit like his sheet. */
function tabSection(pathname: string): string {
  if (pathname === "/") return "/";
  if (pathname.startsWith("/doctors") || pathname.startsWith("/service")) return "/doctors";
  if (pathname.startsWith("/appointments") || pathname.startsWith("/offers")
    || pathname.startsWith("/packages") || pathname.startsWith("/ticket")) return "/appointments";
  if (pathname.startsWith("/account") || pathname.startsWith("/support")) return "/account";
  return pathname;
}

const ROLE_LABEL: Record<Role, string> = {
  PATIENT: "حساب شخصي",
  DOCTOR: "طبيب",
  SECRETARY: "سكرتيرة",
  ADMIN: "مدير النظام",
};


/**
 * الأرقام في الشاشات كلها عربية-هندية. التحويل بيحصل مرة واحدة على النص المعروض،
 * وبيسيب الحقول وأكواد الحجز والأرقام اللاتينية المقصودة (dir=ltr / mono) زي ما هي.
 */
function useArabicDigitsEverywhere() {
  useEffect(() => {
    const AR = "٠١٢٣٤٥٦٧٨٩";
    const SKIP = 'input,textarea,script,style,select,code,[dir="ltr"],.mono';
    const convert = (node: Text) => {
      const v = node.nodeValue;
      if (!v || !/[0-9]/.test(v)) return;
      const next = v.replace(/[0-9]/g, (d) => AR[Number(d)]);
      if (next !== v) node.nodeValue = next;
    };
    const walk = (root: Node) => {
      if (root.nodeType === Node.TEXT_NODE) {
        if (!(root.parentElement?.closest(SKIP))) convert(root as Text);
        return;
      }
      const el = root as Element;
      if (el.closest && el.closest(SKIP)) return;
      el.childNodes.forEach(walk);
    };
    walk(document.body);
    const mo = new MutationObserver((muts) => {
      for (const m of muts) {
        if (m.type === "characterData") {
          const t = m.target as Text;
          if (!t.parentElement?.closest(SKIP)) convert(t);
        } else {
          m.addedNodes.forEach(walk);
        }
      }
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => mo.disconnect();
  }, []);
}

export function App() {
  const store = useStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  useArabicDigitsEverywhere();

  if (!store.actor) {
    // The public landing page is what a visitor sees first; the role screen for
    // Staff sign in at their own address, #/staff; the public pages carry no entry to it.
    return (
      <Routes>
        <Route path="/staff" element={<Login />} />
        {/* دخول الحسابات الشخصية من زر «دخول» في شريط الصفحة العامة. */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/department/:id" element={<Department />} />
        {/* A visitor books without an account; the card and the ticket stay public. */}
        <Route path="/book" element={<Book />} />
        <Route path="/ticket/:code" element={<Ticket />} />
        <Route path="*" element={<Landing />} />
      </Routes>
    );
  }

  /* A capability switched to «إخفاء» for this account drops out of the menu, nothing else changes. */
  const nav = NAV[store.actor.role].filter((item) => {
    if (!item.cap) return true;
    const rights = (store.actor as { rights?: Record<string, { hide?: boolean }> } | null)?.rights?.[item.cap];
    return !rights?.hide;
  });
  // Every screen has the roles that may open it. A URL typed by hand gets the
  // same answer as the menu: you land on your own first screen instead.
  const allow = (roles: Role[], el: React.ReactNode) =>
    (roles.includes(store.actor!.role) ? el : <Navigate to={nav[0].to} replace />);
  const adminOnly = (el: React.ReactNode) => allow(["ADMIN"], el);

  return (
    <div className="app">
      <aside className="side">
        {/* The mark alone: the clinic's name is not written beside the logo. */}
        <div className="brand">
          <div className="brand-mark"><img src={`${import.meta.env.BASE_URL}logo.png`} alt="" /></div>
        </div>
        {nav.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === "/admin" || item.to === "/doctor"} className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}>
            <NavIcon name={item.icon} />
            {item.label}
            {item.to === "/waitlist" && store.waitlist.length > 0 ? <span className="nav-count">{toArabicDigits(store.waitlist.length)}</span> : null}
          </NavLink>
        ))}
        {store.actor.role !== "PATIENT" && nav.length > 4 ? (
          <NavLink to="/more" className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}>
            <NavIcon name="more" />
            المزيد
          </NavLink>
        ) : null}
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
        <Routes>
          <Route path="/" element={store.actor.role === "PATIENT" ? <Home /> : <Navigate to={nav[0].to} />} />
          <Route path="/book" element={<Book />} />
          <Route path="/ticket/:code" element={<Ticket />} />
          <Route path="/my-file" element={<MyFile />} />
          <Route path="/department/:id" element={<Department />} />
          <Route path="/appointments" element={<MyAppointments />} />
          <Route path="/doctors" element={<Doctors />} />
          <Route path="/doctors/:id" element={<DoctorProfilePage />} />
          <Route path="/service/:id" element={<ServiceDetails />} />
          <Route path="/offers/:id" element={<OfferDetails />} />
          <Route path="/offers/:id/book" element={<OfferBooking />} />
          <Route path="/packages" element={<MyPackages />} />
          <Route path="/account" element={<Account />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/reminders" element={allow(["SECRETARY", "ADMIN"], <Reminders />)} />
          <Route path="/support" element={<Support />} />
          <Route path="/doctor" element={allow(["DOCTOR", "ADMIN"], <DoctorPortal />)} />
          <Route path="/doctor/schedule" element={allow(["DOCTOR", "ADMIN"], <DoctorSchedule />)} />
          <Route path="/doctor/account" element={allow(["DOCTOR", "ADMIN"], <DoctorAccount />)} />
          <Route path="/queue" element={allow(["SECRETARY", "ADMIN"], <Queue />)} />
          <Route path="/waitlist" element={allow(["SECRETARY", "ADMIN"], store.can("waitlist.manage") ? <Waitlist /> : <Navigate to={nav[0].to} replace />)} />
          <Route path="/upcoming" element={allow(["SECRETARY", "ADMIN"], store.can("appointments.viewAll") ? <Upcoming /> : <Navigate to={nav[0].to} replace />)} />
          <Route path="/revenue" element={allow(["SECRETARY", "ADMIN"], store.can("money.view") ? <Revenue /> : <Navigate to={nav[0].to} replace />)} />
          <Route path="/admin" element={adminOnly(<AdminDashboard />)} />
          <Route path="/admin/departments" element={adminOnly(<AdminDepartments />)} />
          <Route path="/admin/departments/:id" element={adminOnly(<AdminDepartmentDetail />)} />
          <Route path="/admin/services" element={adminOnly(<AdminServices />)} />
          <Route path="/admin/themes" element={adminOnly(<AdminThemes />)} />
          <Route path="/admin/doctors" element={adminOnly(<AdminDoctors />)} />
          <Route path="/admin/offers" element={adminOnly(<AdminOffers />)} />
          <Route path="/admin/home-images" element={adminOnly(<AdminHomeImages />)} />
          <Route path="/admin/publish-offer" element={adminOnly(<AdminPublishOffer />)} />
          <Route path="/admin/appointments" element={adminOnly(<AdminAppointments />)} />
          <Route path="/admin/patients" element={adminOnly(<AdminPatients />)} />
          <Route path="/admin/reports" element={adminOnly(<AdminReports />)} />
          <Route path="/admin/log" element={adminOnly(<AdminLog />)} />
          <Route path="/admin/stock" element={adminOnly(<AdminStock />)} />
          <Route path="/admin/settings" element={adminOnly(<AdminSettings />)} />
          <Route path="/more" element={<MoreMenu />} />
          <Route path="*" element={<Navigate to={nav[0].to} />} />
        </Routes>
      </main>
      <nav className="tabbar" aria-label="التنقل">
        {(store.actor.role === "PATIENT" ? nav.slice(0, 4) : nav.slice(0, 4)).map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === "/admin"} className={() => (tabSection(pathname) === item.to ? "active" : "")}>
            <span className="tab-ico">
              <NavIcon name={item.icon} />
              {item.to === "/waitlist" && store.waitlist.length > 0 ? <span className="tab-count">{toArabicDigits(store.waitlist.length)}</span> : null}
            </span>
            {item.label}
          </NavLink>
        ))}
        {store.actor.role !== "PATIENT" && nav.length > 4 ? (
          <NavLink to="/more" className={({ isActive }) => (isActive ? "active" : "")}>
            <span className="tab-ico"><NavIcon name="more" /></span>
            المزيد
          </NavLink>
        ) : null}
      </nav>
      {store.toast ? <div className="toast"><span aria-hidden>✓</span> {store.toast}</div> : null}
    </div>
  );
}
