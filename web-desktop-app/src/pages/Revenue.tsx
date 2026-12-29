import { useStore } from "../store";
import { toArabicDate, toArabicTime, toArabicDigits, toArabicNumber } from "../../../core/src";

/** إيراد اليوم: اللي اتحصّل فعلاً، واللي متوقع باقي اليوم. السكرتيرة تشوف الإيراد مش التكلفة ولا الربح. */
export default function Revenue() {
  const store = useStore();
  const today = store.rules.demoDay;
  const hidden = (store.seed.revenueHidden ?? []).includes(today);
  const isManager = store.actor?.role === "ADMIN";
  /* بعد تصفية الحساب الإيراد بيتخبى عن السكرتيرة، والمدير بس يقدر يشوفه أو يرجّعه. */
  if (hidden && !isManager) {
    return (
      <>
        <div className="topbar">
          <div><h1>إيراد اليوم</h1><div className="sub">{toArabicDate(today)}</div></div>
        </div>
        <div className="content">
          <div className="card">
            <div className="empty">
              <b>الإيراد مقفول لليوم ده</b>
              <span>المدير قفل حساب اليوم بعد التصفية. إيراد اليوم هيظهر تاني بكرة الصبح.</span>
            </div>
          </div>
        </div>
      </>
    );
  }
  const day = store.seed.appointments.filter((a) => a.appointmentDate === today);
  const done = day.filter((a) => a.status === "COMPLETED");
  const expected = day.filter((a) => a.status === "CONFIRMED" || a.status === "WAITING" || a.status === "IN_PROGRESS");
  const collected = done.reduce((s, a) => s + store.appointmentRevenue(a), 0);
  const pending = expected.reduce((s, a) => s + store.appointmentRevenue(a), 0);
  const cancelled = day.filter((a) => a.status === "CANCELLED").length;

  return (
    <>
      <div className="topbar">
        <div><h1>إيراد اليوم</h1>
          <div className="sub">{toArabicDate(today)} · {toArabicDigits(day.length)} موعداً · {toArabicDigits(done.length)} تم الكشف فيها</div></div>
        <div className="grow" />
        {isManager ? (
          <button className={`btn sm${hidden ? " gold" : ""}`} onClick={() => store.toggleRevenueHidden(today)}>
            {hidden ? "إظهار الإيراد" : "تصفية الحساب وإخفاء الإيراد"}
          </button>
        ) : null}
      </div>
      <div className="content">
        {hidden ? <div className="card" style={{ borderColor: "#EFC9C4", background: "#FFFCFB" }}>
          <div className="between"><b style={{ fontSize: 13 }}>الإيراد مخفي بعد تصفية الحساب</b><span className="badge grey">مقفول</span></div>
          <div className="tiny" style={{ marginTop: 4 }}>السكرتيرة مش شايفة إيراد اليوم. تقدر ترجّعه بأي وقت من الزرار فوق.</div>
        </div> : null}
        <div className="grid g3">
          <div className="kpi"><div className="t">المحصّل اليوم</div><div className="v">{toArabicNumber(collected)} <small>ج.م</small></div></div>
          <div className="kpi"><div className="t">متوقع باقي اليوم</div><div className="v">{toArabicNumber(pending)} <small>ج.م</small></div></div>
          <div className="kpi"><div className="t">عدد المواعيد الملغاة</div><div className="v">{toArabicNumber(cancelled)}</div></div>
        </div>

        <div className="card">
          <div className="card-head"><h2>تحصيلات اليوم</h2></div>
          {done.length === 0 ? <div className="empty-cell">لسه مفيش زيارة اتقفلت النهارده.</div> : null}
          <div className="svc-list">
            {done.sort((a, b) => a.slotTime.localeCompare(b.slotTime)).map((a) => (
              <div className="svc-row appt-card" key={a.id}>
                <div className="appt-head">
                  <span className="appt-time">{toArabicTime(a.slotTime)}</span>
                  <div className="svc-main">
                    <div className="svc-name">{a.patientNameAr}</div>
                    <div className="svc-meta">{store.serviceName(a.serviceId)} · {store.doctorName(a.doctorId)}</div>
                  </div>
                  <b style={{ fontSize: 13, whiteSpace: "nowrap" }}>{toArabicNumber(store.appointmentRevenue(a))} ج.م</b>
                </div>
                <div className="appt-foot">
                  <span className="tiny mono" dir="ltr">{a.bookingCode}</span>
                </div>
              </div>
            ))}
          </div>
          {done.length > 0 ? (
            <div className="between" style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid var(--border)" }}>
              <b style={{ fontSize: 13 }}>الإجمالي</b>
              <b style={{ fontSize: 15 }}>{toArabicNumber(collected)} ج.م</b>
            </div>
          ) : null}
        </div>

        <div className="card">
          <div className="card-head"><h2>متوقع باقي اليوم</h2></div>
          {expected.length === 0 ? <div className="empty-cell">مفيش مواعيد متبقية النهارده.</div> : null}
          <div className="svc-list">
            {expected.sort((a, b) => a.slotTime.localeCompare(b.slotTime)).map((a) => (
              <div className="svc-row appt-card" key={a.id}>
                <div className="appt-head">
                  <span className="appt-time">{toArabicTime(a.slotTime)}</span>
                  <div className="svc-main">
                    <div className="svc-name">{a.patientNameAr}</div>
                    <div className="svc-meta">{store.serviceName(a.serviceId)} · {store.doctorName(a.doctorId)}</div>
                  </div>
                  <b style={{ fontSize: 13, whiteSpace: "nowrap" }}>{toArabicNumber(store.appointmentRevenue(a))} ج.م</b>
                </div>
                <div className="appt-foot">
                  <span className={`badge ${a.status === "IN_PROGRESS" ? "sky" : a.status === "WAITING" ? "amber" : "green"}`}>{store.statusLabel(a.status)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
        <p className="note">الشاشة دي للإيراد والتحصيل بس. التكلفة وصافي الربح في التقارير، وللمدير فقط.</p>
      </div>
    </>
  );
}
