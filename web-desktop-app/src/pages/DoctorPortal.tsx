import { useStore } from "../store";
import { Avatar } from "../components/Avatar";
import { toArabicDate, toArabicTime, todayIso } from "../../../core/src";

/** مواعيدي: صفحة الطبيب الأولى — حجوزاته هو فقط، بلا أي بيانات مالية. */
export default function DoctorPortal() {
  const store = useStore();
  const day = store.appointmentsFor({ date: store.rules.demoDay });
  // كل حجوزاته هو (الخادم بيرشّحها على الطبيب صاحب الجلسة) بعد يوم العرض.
  const upcoming = store.appointmentsFor()
    .filter((a) => a.appointmentDate > store.rules.demoDay && a.status !== "CANCELLED")
    .sort((a, b) => `${a.appointmentDate} ${a.slotTime}`.localeCompare(`${b.appointmentDate} ${b.slotTime}`));
  const me = store.seed.doctors.find((d) => d.id === store.actor?.doctorId);

  if (!store.can("appointments.viewOwn")) {
    return <div className="content"><div className="card">هذه الشاشة للطبيب فقط.</div></div>;
  }

  return (
    <>
      <div className="topbar doc-top">
        <div className="row" style={{ gap: 10, alignItems: "center" }}>
          <Avatar name={me?.fullNameAr ?? ""} photo={me?.photoUrl} size={42} />
          <div style={{ minWidth: 0 }}>
            <h1>مواعيدي — {me?.fullNameAr}</h1>
            <div className="sub">{me?.titleAr} · {toArabicDate(todayIso())} · بيانات {toArabicDate(store.rules.demoDay)} · مواعيدك فقط، بدون أي بيانات مالية</div>
          </div>
        </div>
        <div className="grow" />
        <span className="badge gold">مواعيدي فقط</span>
        <span className="badge">{day.length} حالات اليوم</span>
      </div>
      <div className="content">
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
          <p className="note" style={{ marginTop: 10 }}>الشاشة دي بتعرض مواعيدك أنت بس. لا تظهر أي مواعيد لزملاء ولا أي أسعار أو إيرادات.</p>
        </div>

        <div className="card">
          <div className="between"><b style={{ fontSize: 13 }}>المواعيد القادمة</b><span className="tiny">{upcoming.length} موعد</span></div>
          {upcoming.length ? (
            <table style={{ marginTop: 8 }}>
              <thead><tr><th>التاريخ</th><th>الوقت</th><th>المريضة</th><th>الخدمة</th><th>الحالة</th></tr></thead>
              <tbody>
                {upcoming.map((a) => (
                  <tr key={a.id}>
                    <td>{toArabicDate(a.appointmentDate)}</td>
                    <td><b className="mono">{toArabicTime(a.slotTime)}</b></td>
                    <td>{a.patientNameAr}</td>
                    <td>{store.serviceName(a.serviceId)}</td>
                    <td><span className={`badge ${a.status === "WAITING" ? "amber" : a.status === "IN_PROGRESS" ? "sky" : "green"}`}>{store.statusLabel(a.status)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="note" style={{ marginTop: 8 }}>لا مواعيد قادمة بعد اليوم.</p>
          )}
        </div>
      </div>
    </>
  );
}
