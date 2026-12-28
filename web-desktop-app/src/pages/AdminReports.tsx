import { useStore } from "../store";

export default function AdminReports() {
  const store = useStore();
  const done = store.seed.appointments.filter((a) => a.status === "COMPLETED");
  const revenue = done.reduce((s, a) => s + store.price(a.serviceId), 0);
  const byBranch = store.seed.branches.map((b) => {
    const rows = done.filter((a) => a.branchId === b.id);
    return { name: b.nameAr, count: rows.length, revenue: rows.reduce((s, a) => s + store.price(a.serviceId), 0) };
  });
  const byDoctor = store.seed.doctors.map((d) => {
    const rows = done.filter((a) => a.doctorId === d.id);
    return { name: d.fullNameAr, count: rows.length, revenue: rows.reduce((s, a) => s + store.price(a.serviceId), 0) };
  });
  const byService = store.seed.services
    .map((s) => ({ name: s.nameAr, count: done.filter((a) => a.serviceId === s.id).length, revenue: done.filter((a) => a.serviceId === s.id).length * s.priceEgp }))
    .filter((s) => s.count > 0)
    .sort((a, b) => b.revenue - a.revenue);
  const maxRevenue = Math.max(...byService.map((s) => s.revenue), 1);
  const avgTicket = done.length ? Math.round(revenue / done.length) : 0;
  const cancelled = store.seed.appointments.filter((a) => a.status === "CANCELLED").length;

  return (
    <>
      <div className="topbar">
        <div><h1>التقارير</h1>
          <div className="sub">أرقام محسوبة من المواعيد المكتملة — مش مُدخلة بليد</div></div>
        <div className="grow" /><span className="badge gold">مدير النظام</span>
      </div>
      <div className="content">
        <div className="grid g4">
          <div className="kpi"><div className="t">إيراد الزيارات المكتملة</div><div className="v">{revenue.toLocaleString("en-US")} <small>ج.م</small></div></div>
          <div className="kpi"><div className="t">متوسط قيمة الزيارة</div><div className="v">{avgTicket.toLocaleString("en-US")} <small>ج.م</small></div></div>
          <div className="kpi"><div className="t">زيارات مكتملة</div><div className="v">{done.length}</div></div>
          <div className="kpi"><div className="t">مواعيد ملغاة</div><div className="v">{cancelled}</div></div>
        </div>

        <div className="grid g2">
          <div className="card">
            <b style={{ fontSize: 13 }}>الإيراد حسب الفرع</b>
            <table style={{ marginTop: 8 }}>
              <thead><tr><th>الفرع</th><th>زيارات</th><th>الإيراد</th></tr></thead>
              <tbody>
                {byBranch.map((b) => (
                  <tr key={b.name}><td>{b.name}</td><td className="mono">{b.count}</td><td className="mono">{b.revenue.toLocaleString("en-US")} ج.م</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="card">
            <b style={{ fontSize: 13 }}>الإيراد حسب الطبيب</b>
            <table style={{ marginTop: 8 }}>
              <thead><tr><th>الطبيب</th><th>زيارات</th><th>الإيراد</th></tr></thead>
              <tbody>
                {byDoctor.map((d) => (
                  <tr key={d.name}><td>{d.name}</td><td className="mono">{d.count}</td><td className="mono">{d.revenue.toLocaleString("en-US")} ج.م</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <b style={{ fontSize: 13 }}>أعلى الخدمات إيراداً</b>
          <div className="grid" style={{ marginTop: 10, gap: 8 }}>
            {byService.map((s) => (
              <div key={s.name}>
                <div className="between" style={{ marginBottom: 4 }}>
                  <span className="tiny">{s.name} · {s.count} زيارة</span>
                  <span className="tiny mono">{s.revenue.toLocaleString("en-US")} ج.م</span>
                </div>
                <div style={{ height: 8, borderRadius: 99, background: "var(--line, #eee)", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${Math.round((s.revenue / maxRevenue) * 100)}%`, background: "var(--accent-deep, #b08a3e)", borderRadius: 99 }} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <p className="note">التقارير دي بتظهر لمدير النظام بس. السكرتيرة بتشوف سعر الزيارة والتحصيل، والطبيب من غير أي مبالغ خالص.</p>
      </div>
    </>
  );
}
