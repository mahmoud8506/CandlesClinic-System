import { Link } from "react-router-dom";
import { useStore } from "../store";

const CAPABILITY_AR: Record<string, string> = {
  "appointments.viewAll": "كل المواعيد",
  "appointments.viewOwn": "مواعيده فقط",
  "appointments.manage": "إدارة المواعيد",
  "appointments.book": "الحجز",
  "appointments.cancelOwn": "إلغاء موعده",
  "patients.view": "بيانات المرضى",
  "departments.manage": "الأقسام",
  "services.manage": "الخدمات والأسعار",
  "doctors.manage": "الأطباء والموظفون",
  "themes.manage": "الثيمات",
  "settings.manage": "الإعدادات",
  "money.view": "سعر الزيارة",
  "money.collect": "التحصيل",
  "money.reports": "التقارير المالية",
  "accounts.view": "الحسابات",
};
const ROLE_AR: Record<string, string> = { ADMIN: "مدير النظام", SECRETARY: "سكرتيرة", DOCTOR: "طبيب", PATIENT: "مريضة" };

export default function AdminSettings() {
  const store = useStore();
  const roles = Object.keys(store.rules.permissions) as (keyof typeof store.rules.permissions)[];

  return (
    <>
      <div className="topbar">
        <div><h1>الإعدادات</h1><div className="sub">بيانات العيادة والفروع والصلاحيات</div></div>
        <div className="grow" /><span className="badge gold">مدير النظام</span>
      </div>
      <div className="content">
        <div className="grid g2">
          <div className="card">
            <b style={{ fontSize: 13 }}>بيانات العيادة</b>
            <table style={{ marginTop: 8 }}>
              <tbody>
                <tr><td className="tiny">الاسم بالعربي</td><td><b>{store.rules.clinic.nameAr}</b></td></tr>
                <tr><td className="tiny">الاسم بالإنجليزي</td><td>{store.rules.clinic.nameEn}</td></tr>
                <tr><td className="tiny">اسم التطبيق</td><td>{store.rules.clinic.productName}</td></tr>
                <tr><td className="tiny">المنطقة الزمنية</td><td className="mono">{store.rules.timezone}</td></tr>
                <tr><td className="tiny">العملة</td><td className="mono">{store.rules.currency}</td></tr>
              </tbody>
            </table>
          </div>
          <div className="card">
            <b style={{ fontSize: 13 }}>أسعار الكشف</b>
            <table style={{ marginTop: 8 }}>
              <tbody>
                <tr><td className="tiny">زيارة أولى</td><td className="mono">{store.rules.consultFees.newVisit} ج.م</td></tr>
                <tr><td className="tiny">إعادة كشف</td><td className="mono">{store.rules.consultFees.followUp} ج.م</td></tr>
                <tr><td className="tiny">استشارة أونلاين</td><td className="mono">{store.rules.consultFees.online} ج.م</td></tr>
              </tbody>
            </table>
            <Link className="btn sm" style={{ marginTop: 12 }} to="/admin/themes">إعدادات الثيمات — {store.rules.themes.length} ثيم</Link>
          </div>
        </div>

        <div className="card">
          <b style={{ fontSize: 13 }}>الفروع</b>
          <table style={{ marginTop: 8 }}>
            <thead><tr><th>الفرع</th><th>العنوان</th><th>الهاتف</th><th>مواعيد العمل</th><th>الحالة</th></tr></thead>
            <tbody>
              {store.seed.branches.map((b) => (
                <tr key={b.id}>
                  <td><b>{b.nameAr}</b></td>
                  <td className="tiny">{b.addressAr}</td>
                  <td className="mono">{b.phone}</td>
                  <td className="tiny">{b.workingHoursAr}</td>
                  <td><span className={`badge ${b.isActive ? "green" : "grey"}`}>{b.isActive ? "مفعّل" : "متوقف"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <b style={{ fontSize: 13 }}>صلاحيات الأدوار</b>
          <table style={{ marginTop: 8 }}>
            <thead><tr><th>الصلاحية</th>{roles.map((r) => <th key={r}>{ROLE_AR[r] ?? r}</th>)}</tr></thead>
            <tbody>
              {Object.keys(CAPABILITY_AR).map((cap) => (
                <tr key={cap}>
                  <td>{CAPABILITY_AR[cap]}</td>
                  {roles.map((r) => (
                    <td key={r} className="mono">{store.rules.permissions[r].includes(cap) ? "✓" : "—"}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="note">الصلاحيات دي هي اللي بتحدد الشاشات اللي كل دور بيشوفها — الشاشة اللي مش مسموحة مش بتظهر أصلاً، مش بتطلع برسالة رفض.</p>
      </div>
    </>
  );
}
