import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../store";
import { Field, Modal } from "../components/Modal";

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
  const navigate = useNavigate();
  const [cleanOpen, setCleanOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [backedUp, setBackedUp] = useState(false);

  const downloadBackup = () => {
    const data = store.exportBackup();
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `candles-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackedUp(true);
    store.notify("تم تنزيل النسخة الاحتياطية");
  };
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
        <div className="card" style={{ borderColor: "#EFC9C4", background: "#FFFCFB" }}>
          <div className="between">
            <div>
              <b style={{ fontSize: 13 }}>بدء قاعدة بيانات جديدة</b>
              <div className="tiny" style={{ marginTop: 4 }}>
                بيمسح بيانات العرض كلها ويسيب حسابك انت بس — للأقسام والخدمات اللي هتدخلها بنفسك.
              </div>
            </div>
            <button className="btn danger-outline" onClick={() => { setTyped(""); setBackedUp(false); setCleanOpen(true); }}>بدء قاعدة بيانات جديدة</button>
          </div>
        </div>

        <p className="note">الصلاحيات دي هي اللي بتحدد الشاشات اللي كل دور بيشوفها — الشاشة اللي مش مسموحة مش بتظهر أصلاً، مش بتطلع برسالة رفض.</p>
      </div>

      <Modal open={cleanOpen} title="بدء قاعدة بيانات جديدة" sub="خطوة نهائية — مش بترجع بالتراجع" onClose={() => setCleanOpen(false)}
        footer={<><button className="btn" onClick={() => setCleanOpen(false)}>إلغاء</button>
          <button className="btn danger" disabled={!backedUp || typed.trim() !== "حذف البيانات"} onClick={() => {
            store.startCleanDatabase();
            setCleanOpen(false);
            navigate("/admin/departments");
          }}>امسح البيانات وابدأ</button></>}>
        <div className="confirm-body">
          <p style={{ margin: 0 }}>هيتم مسح:</p>
          <ul style={{ margin: "6px 0 0", paddingInlineStart: 18 }}>
            <li>{store.seed.appointments.length} موعد</li>
            <li>{store.seed.patients.length} مريضة</li>
            <li>{store.seed.doctors.length} طبيب · {store.seed.staff.length - 1} حساب موظف</li>
            <li>{store.seed.departments.length} قسم · {store.seed.services.length} خدمة</li>
            <li>{store.seed.offers.length} باقة · {store.seed.purchasedPackages.length} باقة متباعة</li>
          </ul>
          <p style={{ margin: "10px 0 0" }}>اللي هيفضل: <b>حسابك انت</b> بس، وقاعدة فاضية تبدأ منها.</p>
        </div>
        <button className="btn" onClick={downloadBackup} disabled={backedUp}>
          {backedUp ? "✓ تم تنزيل النسخة الاحتياطية" : "١. نزّل نسخة احتياطية أولاً"}
        </button>
        <Field label='٢. اكتب "حذف البيانات" للتأكيد'>
          <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="حذف البيانات" />
        </Field>
      </Modal>
    </>
  );
}
