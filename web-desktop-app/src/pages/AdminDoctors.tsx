import { useStore } from "../store";

const ROLE_AR: Record<string, string> = { ADMIN: "مدير النظام", SECRETARY: "سكرتيرة", DOCTOR: "طبيب" };

export default function AdminDoctors() {
  const store = useStore();
  const branches = store.seed.branches;
  const branchName = (id: string | null) => branches.find((b) => b.id === id)?.nameAr ?? "كل الفروع";
  const departmentName = (id: string) => store.seed.departments.find((d) => d.id === id)?.nameAr ?? "";

  return (
    <>
      <div className="topbar">
        <div><h1>الأطباء والموظفون</h1>
          <div className="sub">{store.seed.doctors.length} أطباء · {store.seed.staff.length} حسابات موظفين</div></div>
        <div className="grow" /><span className="badge gold">مدير النظام</span>
      </div>
      <div className="content">
        <div className="grid g4">
          <div className="kpi"><div className="t">الأطباء المفعّلون</div><div className="v">{store.seed.doctors.filter((d) => d.isActive).length}</div></div>
          <div className="kpi"><div className="t">الأقسام المغطّاة</div><div className="v">{new Set(store.seed.doctors.map((d) => d.departmentId)).size}</div></div>
          <div className="kpi"><div className="t">الموظفون</div><div className="v">{store.seed.staff.length}</div></div>
          <div className="kpi"><div className="t">متوسط الخبرة</div><div className="v">{Math.round(store.seed.doctors.reduce((s, d) => s + (d.experienceYears ?? 0), 0) / store.seed.doctors.length)} <small>سنة</small></div></div>
        </div>

        <div className="card">
          <b style={{ fontSize: 13 }}>الأطباء</b>
          <table style={{ marginTop: 8 }}>
            <thead><tr><th>الطبيب</th><th>القسم</th><th>الفرع</th><th>الخبرة</th><th>التقييم</th><th>الحالة</th></tr></thead>
            <tbody>
              {store.seed.doctors.map((d) => (
                <tr key={d.id}>
                  <td><b>{d.fullNameAr}</b><div className="tiny">{d.titleAr}</div></td>
                  <td>{departmentName(d.departmentId)}</td>
                  <td>{branchName(d.branchId)}</td>
                  <td className="mono">{d.experienceYears ?? 0} سنة</td>
                  <td className="mono">{(d.rating ?? 0).toFixed(1)} ★</td>
                  <td><span className={`badge ${d.isActive ? "green" : "grey"}`}>{d.isActive ? "مفعّل" : "موقوف"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <b style={{ fontSize: 13 }}>حسابات الموظفين</b>
          <table style={{ marginTop: 8 }}>
            <thead><tr><th>الاسم</th><th>الدور</th><th>الهاتف</th><th>الفرع</th><th>الحالة</th></tr></thead>
            <tbody>
              {store.seed.staff.map((s) => (
                <tr key={s.id}>
                  <td><b>{s.fullNameAr}</b></td>
                  <td><span className={`badge ${s.role === "ADMIN" ? "gold" : "sky"}`}>{ROLE_AR[s.role] ?? s.role}</span></td>
                  <td className="mono">{s.phone}</td>
                  <td>{branchName(s.branchId)}</td>
                  <td><span className={`badge ${s.isActive ? "green" : "grey"}`}>{s.isActive ? "مفعّل" : "موقوف"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="note">كل طبيب بيشوف مواعيده هو بس، ومن غير أي بيانات مالية — الصلاحيات دي محفوظة في قواعد العيادة ومش بتتعدل من الشاشة.</p>
      </div>
    </>
  );
}
