import { Link } from "react-router-dom";
import { useStore } from "../store";
import { toArabicDate, todayIso } from "../../../core/src";

export default function AdminDashboard() {
  const store = useStore();
  if (!store.can("accounts.view")) {
    return <div className="content"><div className="card">هذه الشاشة لمدير النظام فقط.</div></div>;
  }
  const today = store.seed.appointments.filter((a) => a.appointmentDate === store.rules.demoDay);
  const completed = store.seed.appointments.filter((a) => a.status === "COMPLETED");
  const revenue = completed.reduce((sum, a) => sum + store.price(a.serviceId), 0);
  const departments = store.seed.departments;
  const activeDepartments = departments.filter((d) => d.isActive).length;

  const perService = store.seed.services
    .map((s) => ({ name: s.nameAr, count: store.seed.appointments.filter((a) => a.serviceId === s.id).length }))
    .sort((a, b) => b.count - a.count);

  return (
    <>
      <div className="topbar">
        <div><h1>لوحة الإدارة المتكاملة</h1><div className="sub">{toArabicDate(todayIso())} · بيانات {toArabicDate(store.rules.demoDay)} · كل الفروع</div></div>
        <div className="grow" /><span className="badge gold">مدير النظام</span>
      </div>
      <div className="content">
        <div className="grid g4">
          <div className="kpi"><div className="t">حجوزات يوم البيانات</div><div className="v">{today.length}</div></div>
          <div className="kpi"><div className="t">إيراد الزيارات المكتملة</div><div className="v">{revenue.toLocaleString("en-US")} <small>ج.م</small></div></div>
          <div className="kpi"><div className="t">الأقسام المفعّلة</div><div className="v">{activeDepartments} <small>من {departments.length}</small></div></div>
          <div className="kpi"><div className="t">الأطباء</div><div className="v">{store.seed.doctors.length}</div></div>
        </div>

        {store.audit.length ? (
          <div className="card">
            <b style={{ fontSize: 13 }}>آخر التغييرات</b>
            <table style={{ marginTop: 8 }}>
              <thead><tr><th>الوقت</th><th>الإجراء</th><th>على إيه</th><th>بواسطة</th></tr></thead>
              <tbody>
                {store.audit.slice(0, 6).map((a) => (
                  <tr key={a.id}>
                    <td className="tiny mono">{new Date(a.at).toLocaleString("ar-EG", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })}</td>
                    <td><span className={`badge ${a.action === "ADD" ? "green" : a.action === "DELETE" ? "grey" : "sky"}`}>{a.action === "ADD" ? "إضافة" : a.action === "DELETE" ? "حذف" : a.action === "ARCHIVE" ? "أرشفة" : a.action === "CANCEL" ? "إلغاء" : "تعديل"}</span></td>
                    <td>{a.entity}: <b>{a.entityName}</b></td>
                    <td className="tiny">{a.actor}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        <div className="grid g2">
          <div className="card">
            <b style={{ fontSize: 13 }}>أفضل الخدمات</b>
            <table style={{ marginTop: 8 }}>
              <thead><tr><th>الخدمة</th><th>عدد الحجوزات</th><th>السعر</th></tr></thead>
              <tbody>
                {perService.map((s) => (
                  <tr key={s.name}><td>{s.name}</td><td className="mono">{s.count}</td>
                    <td className="mono">{store.seed.services.find((x) => x.nameAr === s.name)?.priceEgp} ج.م</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="card">
            <b style={{ fontSize: 13 }}>إدارة النظام</b>
            <div className="grid" style={{ marginTop: 10 }}>
              <Link className="btn" to="/admin/departments">إدارة الأقسام والخدمات — {departments.length} أقسام · {store.seed.services.length} خدمات</Link>
              <Link className="btn" to="/admin/services">الخدمات والأسعار — تعديل السعر والقسم</Link>
              <Link className="btn" to="/admin/themes">الثيمات — {store.rules.themes.length} ثيم</Link>
            </div>
            <p className="note" style={{ marginTop: 12 }}>الحسابات والتقارير المالية تظهر هنا فقط — مش في شاشة السكرتيرة ولا الطبيب.</p>
          </div>
        </div>
      </div>
    </>
  );
}
