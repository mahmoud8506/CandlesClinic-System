import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "../store";
import { Avatar } from "../components/Avatar";

/**
 * حسابي للطبيب: اسم المستخدم والخروج.
 * كلمة المرور متخزّنة مشفّرة، فالصفحة بتقول كده بدل ما تعرض قيمة مش موجودة.
 */
export default function DoctorAccount() {
  const store = useStore();
  const navigate = useNavigate();
  const me = store.seed.staff.find((s) => s.id === store.actor?.id);
  const [show, setShow] = useState(false);
  // كلمة المرور بتتخزن مقروءة بقرار صاحبه، فبتظهر له هو في صفحته.
  const password = me?.passwordPlain;
  // صورتها من شاشة الأطباء في الحسابات؛ ولو مفيش صورة يظهر الحرف الأول بدلها.
  const doctor = store.seed.doctors.find((d) => d.id === (me?.doctorId ?? store.actor?.doctorId));

  return (
    <>
      <div className="topbar home-top">
        <div>
          <h1>حسابي</h1>
          <div className="sub">{me?.fullNameAr ?? store.actor?.displayNameAr}</div>
        </div>
      </div>
      <div className="content">
        <div className="card" style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Avatar name={me?.fullNameAr ?? "طبيب"} photo={doctor?.photoUrl} size={56} />
          <div style={{ minWidth: 0 }}>
            <b style={{ fontSize: 14 }}>{me?.fullNameAr ?? store.actor?.displayNameAr}</b>
            <div className="tiny">{doctor?.titleAr ?? ""}</div>
          </div>
        </div>
        <div className="card">
          <div className="between" style={{ padding: "6px 0" }}>
            <span className="tiny">اسم المستخدم</span>
            <b className="mono" dir="ltr">{me?.username ?? "—"}</b>
          </div>
          <div className="between" style={{ padding: "6px 0", borderTop: "1px solid var(--line)" }}>
            <span className="tiny">الدور</span>
            <span>{store.actor?.role === "DOCTOR" ? "طبيب" : "مدير النظام"}</span>
          </div>
          <div className="between" style={{ padding: "6px 0", borderTop: "1px solid var(--line)" }}>
            <span className="tiny">كلمة المرور</span>
            {password ? (
              <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <b className="mono" dir="ltr">{show ? password : "••••••••"}</b>
                <button type="button" className="btn sm ghost" onClick={() => setShow((v) => !v)}>{show ? "إخفاء" : "إظهار"}</button>
              </span>
            ) : (
              <span className="tiny">لسه متعيّنتش من بعد التحديث — المدير يعيّن واحدة جديدة فتظهر هنا</span>
            )}
          </div>
        </div>
        <p className="note">كلمة المرور دي تخصك أنت، وتظهر في صفحتك وحدك. لتغييرها اطلب من مدير النظام يعيّن واحدة جديدة.</p>
        <button className="btn" style={{ width: "100%" }} onClick={() => { store.logout(); navigate("/"); }}>تسجيل الخروج</button>
      </div>
    </>
  );
}
