import { useStore } from "../store";
import { toArabicDate } from "../../../core/src";

export default function AdminOffers() {
  const store = useStore();
  const offers = store.seed.offers;
  const totalValue = offers.reduce((s, o) => s + o.priceEgp, 0);
  const totalSessions = offers.reduce((s, o) => s + o.sessionsCount, 0);

  return (
    <>
      <div className="topbar">
        <div><h1>العروض والباقات</h1>
          <div className="sub">{offers.length} عروض · {totalSessions} جلسة</div></div>
        <div className="grow" /><span className="badge gold">مدير النظام</span>
      </div>
      <div className="content">
        <div className="grid g3">
          <div className="kpi"><div className="t">العروض المفعّلة</div><div className="v">{offers.filter((o) => o.isActive).length} <small>من {offers.length}</small></div></div>
          <div className="kpi"><div className="t">إجمالي الجلسات</div><div className="v">{totalSessions}</div></div>
          <div className="kpi"><div className="t">قيمة الباقات</div><div className="v">{totalValue.toLocaleString("en-US")} <small>ج.م</small></div></div>
        </div>

        <div className="grid g3">
          {offers.map((o) => {
            const was = o.originalPriceEgp ?? o.priceEgp;
            const off = Math.round(((was - o.priceEgp) * 100) / was);
            return (
              <div className="card" key={o.id}>
                <div className="between">
                  <b style={{ fontSize: 13 }}>{o.titleAr}</b>
                  <span className="badge gold">خصم {off}%</span>
                </div>
                <div className="tiny" style={{ marginTop: 6 }}>{o.descriptionAr}</div>
                <div className="row" style={{ marginTop: 10 }}>
                  <b style={{ fontSize: 18, color: "var(--accent-deep)" }}>{o.priceEgp.toLocaleString("en-US")} ج.م</b>
                  <span className="tiny" style={{ textDecoration: "line-through" }}>{was.toLocaleString("en-US")} ج.م</span>
                </div>
                <div className="between" style={{ marginTop: 10 }}>
                  <span className="tiny">{o.sessionsCount} جلسات · ساري حتى {toArabicDate(o.validUntil ?? "")}</span>
                  <span className={`badge ${o.isActive ? "green" : "grey"}`}>{o.isActive ? "مفعّل" : "متوقف"}</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="card">
          <b style={{ fontSize: 13 }}>الباقات المشتراة</b>
          <table style={{ marginTop: 8 }}>
            <thead><tr><th>المريضة</th><th>الباقة</th><th>الجلسات المستخدمة</th><th>الحالة</th></tr></thead>
            <tbody>
              {store.seed.purchasedPackages.map((p) => (
                <tr key={p.id}>
                  <td><b>{store.seed.patients.find((x) => x.id === p.patientId)?.fullNameAr ?? "—"}</b></td>
                  <td>{offers.find((o) => o.id === p.offerId)?.titleAr ?? "—"}</td>
                  <td className="mono">{p.sessionsUsed} من {p.sessionsTotal}</td>
                  <td><span className={`badge ${p.status === "ACTIVE" ? "green" : "grey"}`}>{p.status === "ACTIVE" ? "نشطة" : "منتهية"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
