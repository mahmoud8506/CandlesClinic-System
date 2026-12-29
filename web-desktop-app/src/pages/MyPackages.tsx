import { Link } from "react-router-dom";
import { useStore } from "../store";
import { toArabicDate, toArabicTime } from "../../../core/src";

/** باقاتي النشطة — the approved sheet: progress bars, next session, share. */
export default function MyPackages() {
  const store = useStore();
  const mine = store.seed.purchasedPackages.filter((p) => store.actor?.role !== "PATIENT" || p.patientId === store.actor.id);
  const active = mine.filter((p) => p.status === "ACTIVE");
  const remaining = active.reduce((sum, p) => sum + Math.max(0, p.sessionsTotal - p.sessionsUsed), 0);
  const nextOf = (offerId: string) => {
    const p = store.seed.purchasedPackages.find((x) => x.offerId === offerId);
    if (!p || !store.actor) return null;
    const list = store.appointmentsFor(store.actor).filter((a) => a.status !== "CANCELLED" && a.appointmentDate >= new Date().toISOString().slice(0, 10));
    return list[0] ?? null;
  };

  return (
    <>
      <div className="topbar"><div><h1>باقاتي النشطة</h1>
        <div className="sub">لديك {active.length} {active.length === 1 ? "باقة نشطة" : "باقات نشطة"} · {remaining} جلسات متبقية</div></div></div>
      <div className="content">
        {active.length === 0 ? <div className="card">لا توجد باقات نشطة. <Link className="lnk" to="/">تصفحي العروض</Link></div> : null}
        {active.map((p) => {
          const offer = store.seed.offers.find((o) => o.id === p.offerId);
          const pct = p.sessionsTotal ? Math.round((p.sessionsUsed / p.sessionsTotal) * 100) : 0;
          const next = nextOf(p.offerId);
          return (
            <div className="card" key={p.id}>
              <b style={{ fontSize: 13.5 }}>{offer?.titleAr ?? "باقة"}</b>
              <div className="tiny" style={{ marginTop: 2 }}>{offer?.descriptionAr}</div>
              <div className="tiny" style={{ marginTop: 10 }}>تم استخدام {p.sessionsUsed} من {p.sessionsTotal} جلسات</div>
              <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                <span style={{ width: `${pct}%` }} />
              </div>
              <div className="row" style={{ justifyContent: "space-between", marginTop: 8 }}>
                <span className="tiny">نسبة الاستخدام {pct}%</span>
                <span className="tiny">تنتهي {p.expiresAt}</span>
              </div>
              <div className="tiny" style={{ marginTop: 8 }}>
                {next ? `الجلسة القادمة: ${toArabicDate(next.appointmentDate)} · ${toArabicTime(next.slotTime)}` : "لا يوجد موعد قادم لهذه الباقة"}
              </div>
              <Link className="btn sm" style={{ marginTop: 8, display: "block", textAlign: "center" }} to={`/book?offer=${p.offerId}`}>حجز الجلسة التالية</Link>
            </div>
          );
        })}
        <a className="btn green" style={{ width: "100%" }} href="https://wa.me/?text=%D8%A8%D8%A7%D9%82%D8%A7%D8%AA%20%D8%B9%D9%8A%D8%A7%D8%AF%D8%A9%20Candles%20Clinic" target="_blank" rel="noreferrer">مشاركة العرض مع صديقة عبر واتساب</a>
      </div>
    </>
  );
}
