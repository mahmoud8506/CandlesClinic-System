import { useStore } from "../store";
import { toArabicDate, toArabicDigits, toArabicTime } from "../../../core/src";

/** تذكيرات الغد: مواعيد الغد في قائمة واحدة، وزر واتساب لكل مريضة برسالة جاهزة. */
export default function Reminders() {
  const store = useStore();
  const tomorrow = (() => {
    const [y, m, d] = store.rules.demoDay.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + 1));
    return dt.toISOString().slice(0, 10);
  })();
  const list = store.appointmentsFor({ date: tomorrow }).filter((a) => a.status !== "CANCELLED");

  return (
    <>
      <div className="topbar">
        <div>
          <h1>تذكيرات الغد</h1>
          <div className="sub">{toArabicDate(tomorrow)} · {toArabicDigits(list.length)} موعد</div>
        </div>
        <div className="grow" />
        <span className="badge gold">{toArabicDigits(list.length)} موعد</span>
      </div>
      <div className="content">
        <div className="card">
          {list.length === 0 ? <div className="empty-cell">لا مواعيد غدًا.</div> : (
            <div className="svc-list">
              {list.map((a) => {
                const branch = store.seed.branches.find((b) => b.id === a.branchId);
                const text = store.whatsappMessage("tpl-reminder", {
                  PatientName: a.patientNameAr,
                  DoctorName: store.doctorName(a.doctorId),
                  Date: toArabicDate(a.appointmentDate),
                  Time: toArabicTime(a.slotTime),
                  BranchAddress: branch?.addressAr ?? "",
                });
                return (
                  <div className="svc-row" key={a.id}>
                    <div className="svc-main">
                      <div className="svc-name">{a.patientNameAr} · <span className="mono" dir="ltr">{a.bookingCode}</span></div>
                      <div className="svc-meta">
                        {toArabicTime(a.slotTime)} · {store.doctorName(a.doctorId)}
                      </div>
                      <div className="svc-meta">
                        {store.serviceName(a.serviceId)} · {branch?.nameAr}
                      </div>
                    </div>
                    <span className={`badge ${a.status === "COMPLETED" ? "green" : "sky"}`}>{store.statusLabel(a.status)}</span>
                    <div className="row-actions">
                      <a className="btn sm green" href={`https://wa.me/${(a.patientPhone ?? "").replace(/[^0-9]/g, "")}?text=${encodeURIComponent(text)}`}
                        target="_blank" rel="noreferrer">واتساب</a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <p className="note">
          الرسالة جاهزة من قالب «تذكير بالموعد» في جدول قوالب واتساب. الزر يفتح واتساب على رقم المريضة والرسالة مكتوبة، والإرسال بيدك؛ لا تُرسل أي رسالة تلقائيًا.
        </p>
      </div>
    </>
  );
}
