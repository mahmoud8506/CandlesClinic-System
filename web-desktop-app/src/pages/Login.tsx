import { Link } from "react-router-dom";
import { useStore } from "../store";
import type { Role } from "../../../core/src";

const ROLES: { role: Role; title: string; sub: string }[] = [
  { role: "PATIENT", title: "دخول مريضة", sub: "حجز موعد ومتابعة الحجوزات" },
  { role: "SECRETARY", title: "دخول السكرتيرة", sub: "طابور اليوم وتسجيل الخدمة والسعر" },
  { role: "DOCTOR", title: "دخول الطبيب", sub: "مواعيدك أنت فقط، بدون أي بيانات مالية" },
  { role: "ADMIN", title: "دخول مدير النظام", sub: "كل الصلاحيات والحسابات والتقارير" },
];

export default function Login() {
  const store = useStore();
  return (
    <div className="center">
      <Link className="lnk" to="/" style={{ position: "absolute", top: 18, insetInlineStart: 22, fontSize: 12 }}>‹ رجوع للموقع</Link>
      <div className="card login-card">
        <div className="login-brand">
          <div className="mark">✦</div>
          <h1>{store.rules.clinic.productName}</h1>
          <p>{store.rules.clinic.nameAr} · حجز المواعيد</p>
        </div>
        <div className="role-list">
          {ROLES.map((r) => (
            <button key={r.role} className="role-btn" onClick={() => store.login(r.role)}>
              <span className="badge gold">{r.role === "ADMIN" ? "كل الصلاحيات" : r.role === "DOCTOR" ? "مواعيده فقط" : r.role === "SECRETARY" ? "فرع المنصورة" : "مريم أحمد"}</span>
              <div style={{ flex: 1 }}>
                <b>{r.title}</b>
                <span>{r.sub}</span>
              </div>
            </button>
          ))}
        </div>
        <p className="note" style={{ marginTop: 14, textAlign: "center" }}>
          نسخة تجريبية ببيانات وهمية — لا يوجد أي بيانات مرضى حقيقية.
        </p>
      </div>
    </div>
  );
}
