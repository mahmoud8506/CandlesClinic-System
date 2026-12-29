import { useStore } from "../store";
import { Avatar } from "../components/Avatar";
import { toArabicDate, toArabicDigits, toArabicTime, todayIso } from "../../../core/src";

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
        <div className="doc-id">
          <Avatar name={me?.fullNameAr ?? ""} photo={me?.photoUrl} size={38} />
          <div className="doc-id-txt">
            <h1>مواعيدي</h1>
            <div className="sub">{me?.fullNameAr} · {me?.titleAr}</div>
          </div>
        </div>
        <div className="grow" />
        <span className="badge gold">مواعيدي فقط</span>
        <span className="badge">{toArabicDigits(day.length)} حالات اليوم</span>
      </div>
      <div className="content">
        <div className="card">
          <div className="between"><b style={{ fontSize: 13 }}>مواعيد اليوم</b><span className="tiny">{toArabicDigits(day.length)} حالة</span></div>
          <div className="svc-list" style={{ marginTop: 10 }}>
            {day.length === 0 ? (
              <div className="empty-state">
                <div className="glyph"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 3v4M16 3v4M3 11h18" /></svg></div>
                <b>لا حالات اليوم</b>
                <span>مواعيدك المؤكدة اليوم تظهر هنا لحظة بلحظة.</span>
              </div>
            ) : day.map((a) => (
              <div className="svc-row appt-card" key={a.id}>
                <div className="appt-head">
                  <span className="appt-time">{toArabicTime(a.slotTime)}</span>
                  <div className="svc-main">
                    <div className="svc-name">{a.patientNameAr}</div>
                    <div className="svc-meta">{store.serviceName(a.serviceId)}</div>
                  </div>
                  <span className={`badge ${a.status === "IN_PROGRESS" ? "sky" : a.status === "WAITING" ? "amber" : a.status === "COMPLETED" ? "grey" : "green"}`}>{store.statusLabel(a.status)}</span>
                </div>
                <div className="appt-foot">
                  <span className="tiny mono" dir="ltr">{a.bookingCode}</span>
                  <span className="tiny">{store.seed.branches.find((b) => b.id === a.branchId)?.nameAr}</span>
                  <div className="row-actions">
                    {a.status !== "COMPLETED" && a.status !== "CANCELLED" ? (
                      <button className="btn sm" onClick={() => store.setStatus(a.id, a.status === "IN_PROGRESS" ? "COMPLETED" : "IN_PROGRESS")}>
                        {a.status === "IN_PROGRESS" ? "إنهاء الكشف" : "بدء الكشف"}
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <p className="note" style={{ marginTop: 10 }}>الشاشة دي بتعرض مواعيدك أنت بس. لا تظهر أي مواعيد لزملاء ولا أي أسعار أو إيرادات.</p>
        </div>

        <div className="card">
          <div className="between"><b style={{ fontSize: 13 }}>المواعيد القادمة</b><span className="tiny">{toArabicDigits(upcoming.length)} موعد</span></div>
          {upcoming.length ? (
            <div className="svc-list" style={{ marginTop: 10 }}>
              {upcoming.map((a) => (
                <div className="svc-row appt-card" key={a.id}>
                  <div className="appt-head">
                    <span className="appt-time">{toArabicTime(a.slotTime)}</span>
                    <div className="svc-main">
                      <div className="svc-name">{a.patientNameAr}</div>
                      <div className="svc-meta">{store.serviceName(a.serviceId)}</div>
                    </div>
                    <span className={`badge ${a.status === "WAITING" ? "amber" : a.status === "IN_PROGRESS" ? "sky" : "green"}`}>{store.statusLabel(a.status)}</span>
                  </div>
                  <div className="appt-foot">
                    <span className="tiny mono" dir="ltr">{a.bookingCode}</span>
                    <span className="tiny">{toArabicDate(a.appointmentDate)}</span>
                    <span className="tiny">{store.seed.branches.find((b) => b.id === a.branchId)?.nameAr}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="note" style={{ marginTop: 8 }}>لا مواعيد قادمة بعد اليوم.</p>
          )}
        </div>
      </div>
    </>
  );
}
