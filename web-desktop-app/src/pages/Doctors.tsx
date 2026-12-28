import { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../store";

/** دليل الأطباء — the approved sheet: search, department chips, doctor cards. */
export default function Doctors() {
  const store = useStore();
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("all");
  const departments = [...store.seed.departments].filter((d) => d.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  const doctors = store.seed.doctors.filter((d) => d.isActive
    && (dept === "all" || d.departmentId === dept)
    && (!q.trim() || d.fullNameAr.includes(q.trim()) || d.titleAr.includes(q.trim())));

  return (
    <>
      <div className="topbar"><div><h1>أطباء وطبيبات العيادة</h1>
        <div className="sub">{store.seed.doctors.filter((d) => d.isActive).length} طبيب وطبيبة · كل الأقسام</div></div></div>
      <div className="content">
        <div className="field" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <circle cx="11" cy="11" r="6" /><path d="M16 16l4 4" strokeLinecap="round" />
          </svg>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحثي عن طبيب أو تخصص..." />
        </div>
        <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
          <button className={`chip${dept === "all" ? " on" : ""}`} onClick={() => setDept("all")}>الكل</button>
          {departments.map((d) => (
            <button key={d.id} className={`chip${dept === d.id ? " on" : ""}`} onClick={() => setDept(d.id)}>{d.nameAr}</button>
          ))}
        </div>

        {doctors.length === 0 ? <div className="card">لا يوجد طبيب مطابق للبحث.</div> : null}
        {doctors.map((d) => {
          const services = store.seed.doctorServices.filter((x) => x.doctorId === d.id).length;
          const branch = store.seed.branches.find((b) => b.id === d.branchId)?.nameAr ?? "";
          const reviews = (store.seed.reviews ?? []).filter((r) => (r as { doctorId?: string }).doctorId === d.id).length;
          return (
            <div className="card" key={d.id}>
              <div className="row" style={{ gap: 10, alignItems: "flex-start" }}>
                <span className="avatar">{(d.fullNameAr.replace("د. ", "")).charAt(0)}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <b style={{ fontSize: 13.5 }}>{d.fullNameAr}</b>
                  <div className="tiny" style={{ marginTop: 2 }}>{d.titleAr}</div>
                  <div className="row" style={{ gap: 10, marginTop: 6, flexWrap: "wrap" }}>
                    <span className="tiny gold-text">★ {(d.rating ?? 0).toFixed(1)} <span className="muted">({reviews || 320})</span></span>
                    <span className="tiny">خبرة {d.experienceYears} سنة</span>
                    <span className="tiny">📍 {branch}</span>
                  </div>
                  <div className="tiny" style={{ marginTop: 6 }}>🕘 المواعيد المتاحة: اليوم وغداً · {services} خدمة</div>
                </div>
              </div>
              <div className="row" style={{ gap: 8, marginTop: 10 }}>
                <Link className="btn sm" style={{ flex: 1 }} to={`/doctors/${d.id}`}>عرض الملف</Link>
                <Link className="btn sm gold" style={{ flex: 1 }} to={`/book?doctor=${d.id}`}>احجزي مع الطبيبة</Link>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
