import { useStore } from "../store";
import { toArabicDate, toArabicTime, todayIso, WEEKDAYS_AR } from "../../../core/src";

export default function DoctorPortal() {
  const store = useStore();
  const day = store.appointmentsFor({ date: store.rules.demoDay });
  const schedule = store.doctorSchedule(store.actor?.doctorId ?? "");
  const me = store.seed.doctors.find((d) => d.id === store.actor?.doctorId);
  const slots = store.slotsFor(store.actor?.doctorId ?? "", store.rules.demoDay);
  const free = slots.filter((s) => s.available).length;

  if (!store.can("appointments.viewOwn")) {
    return <div className="content"><div className="card">هذه الشاشة للطبيب فقط.</div></div>;
  }

  return (
    <>
      <div className="topbar">
        <div>
          <h1>بوابة الطبيب — {me?.fullNameAr}</h1>
          <div className="sub">{me?.titleAr} · {toArabicDate(todayIso())} · بيانات {toArabicDate(store.rules.demoDay)} · مواعيدك فقط، بدون أي بيانات مالية</div>
        </div>
        <div className="grow" />
        <span className="badge gold">مواعيدي فقط</span>
        <span className="badge">{day.length} حالات اليوم</span>
      </div>
      <div className="content">
        <div className="grid" style={{ gridTemplateColumns: "1.6fr 1fr" }}>
          <div className="card">
            <div className="between"><b style={{ fontSize: 13 }}>مواعيد اليوم</b><span className="tiny">{day.length} حالة</span></div>
            <table style={{ marginTop: 8 }}>
              <thead><tr><th>الوقت</th><th>المريضة</th><th>الخدمة</th><th>الحالة</th><th>إجراء</th></tr></thead>
              <tbody>
                {day.map((a) => (
                  <tr key={a.id}>
                    <td><b className="mono">{toArabicTime(a.slotTime)}</b></td>
                    <td>{a.patientNameAr}</td>
                    <td>{store.serviceName(a.serviceId)}</td>
                    <td><span className={`badge ${a.status === "IN_PROGRESS" ? "sky" : a.status === "WAITING" ? "amber" : a.status === "COMPLETED" ? "grey" : "green"}`}>{store.statusLabel(a.status)}</span></td>
                    <td>
                      {a.status !== "COMPLETED" && a.status !== "CANCELLED" ? (
                        <button className="btn sm" onClick={() => store.setStatus(a.id, a.status === "IN_PROGRESS" ? "COMPLETED" : "IN_PROGRESS")}>
                          {a.status === "IN_PROGRESS" ? "إنهاء الكشف" : "بدء الكشف"}
                        </button>
                      ) : <span className="tiny">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="card">
            <b style={{ fontSize: 13 }}>جدول المواعيد</b>
            <div className="label" style={{ marginTop: 10 }}>أيام العمل</div>
            <div className="row wrap">
              {WEEKDAYS_AR.map((d, i) => {
                const days = schedule
                  ? (Array.isArray(schedule.workingDays) ? schedule.workingDays : String(schedule.workingDays).split(",").map(Number))
                  : [];
                return <span key={d} className={`chip${days.includes(i) ? " on" : ""}`} style={{ padding: "6px 9px", fontSize: 11 }}>{d}</span>;
              })}
            </div>
            <div className="between" style={{ marginTop: 12 }}><span className="tiny">من</span><b style={{ fontSize: 12.5 }}>{schedule?.startTime}</b></div>
            <div className="between" style={{ marginTop: 6 }}><span className="tiny">إلى</span><b style={{ fontSize: 12.5 }}>{schedule?.endTime}</b></div>
            <div className="between" style={{ marginTop: 6 }}><span className="tiny">الراحة</span><b style={{ fontSize: 12.5 }}>{schedule?.breakStart} — {schedule?.breakEnd}</b></div>
            <div className="between" style={{ marginTop: 6 }}><span className="tiny">مدة الكشف</span><b style={{ fontSize: 12.5 }}>{schedule?.slotDurationMinutes} دقيقة</b></div>
            <div className="card soft" style={{ marginTop: 12 }}>
              <div className="tiny">المواعيد المتاحة اليوم</div>
              <b style={{ fontSize: 18 }}>{free} من {slots.length}</b>
            </div>
            <p className="note" style={{ marginTop: 10 }}>الشاشة دي بتعرض مواعيدك أنت بس. لا تظهر أي مواعيد لزملاء ولا أي أسعار أو إيرادات.</p>
          </div>
        </div>
      </div>
    </>
  );
}
