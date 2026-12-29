import { useStore } from "../store";
import { Avatar } from "../components/Avatar";
import { toArabicDate, toArabicDigits, toArabicTime, todayIso, WEEKDAYS_AR } from "../../../core/src";

/** جدول المواعيد: صفحة الطبيب الثانية — أيام عمله وساعاته والمواعيد المتاحة. */
export default function DoctorSchedule() {
  const store = useStore();
  const me = store.seed.doctors.find((d) => d.id === store.actor?.doctorId);
  const schedule = store.doctorSchedule(store.actor?.doctorId ?? "");
  const slots = store.slotsFor(store.actor?.doctorId ?? "", store.rules.demoDay);
  const free = slots.filter((s) => s.available).length;
  const days = schedule
    ? (Array.isArray(schedule.workingDays) ? schedule.workingDays : String(schedule.workingDays).split(",").map(Number))
    : [];

  if (!store.can("appointments.viewOwn")) {
    return <div className="content"><div className="card">هذه الشاشة للطبيب فقط.</div></div>;
  }

  return (
    <>
      <div className="topbar doc-top">
        <div className="row" style={{ gap: 10, alignItems: "center" }}>
          <Avatar name={me?.fullNameAr ?? ""} photo={me?.photoUrl} size={42} />
          <div style={{ minWidth: 0 }}>
            <h1>جدول المواعيد — {me?.fullNameAr}</h1>
            <div className="sub">{me?.titleAr} · {toArabicDate(todayIso())} · بيانات {toArabicDate(store.rules.demoDay)} · جدولك أنت فقط</div>
          </div>
        </div>
        <div className="grow" />
        <span className="badge gold">جدولي فقط</span>
      </div>
      <div className="content">
        <div className="grid g2">
          <div className="card">
            <b style={{ fontSize: 13 }}>أيام العمل</b>
            <div className="row wrap" style={{ marginTop: 10 }}>
              {WEEKDAYS_AR.map((d, i) => (
                <span key={d} className={`chip${days.includes(i) ? " on" : ""}`} style={{ padding: "6px 9px", fontSize: 11 }}>{d}</span>
              ))}
            </div>
            <div className="between" style={{ marginTop: 14 }}><span className="tiny">من</span><b style={{ fontSize: 12.5 }}>{schedule ? toArabicTime(schedule.startTime) : "—"}</b></div>
            <div className="between" style={{ marginTop: 6 }}><span className="tiny">إلى</span><b style={{ fontSize: 12.5 }}>{schedule ? toArabicTime(schedule.endTime) : "—"}</b></div>
            <div className="between" style={{ marginTop: 6 }}><span className="tiny">الراحة</span><b style={{ fontSize: 12.5 }}>{schedule?.breakStart && schedule?.breakEnd ? `${toArabicTime(schedule.breakStart)} — ${toArabicTime(schedule.breakEnd)}` : "—"}</b></div>
            <div className="between" style={{ marginTop: 6 }}><span className="tiny">مدة الكشف</span><b style={{ fontSize: 12.5 }}>{schedule ? toArabicDigits(schedule.slotDurationMinutes) : "—"} دقيقة</b></div>
          </div>

          <div className="card">
            <b style={{ fontSize: 13 }}>المواعيد المتاحة اليوم</b>
            <div className="card soft" style={{ marginTop: 10 }}>
              <div className="tiny">المتاح من إجمالي مواعيد اليوم</div>
              <b style={{ fontSize: 22 }}>{free} من {slots.length}</b>
            </div>
            <div className="row wrap" style={{ marginTop: 10 }}>
              {slots.map((s) => (
                <span key={s.slotTime} className={`chip${s.available ? " on" : ""}`} style={{ padding: "5px 8px", fontSize: 11 }}>{toArabicTime(s.slotTime)}</span>
              ))}
            </div>
            <p className="note" style={{ marginTop: 10 }}>الشاشة دي بتعرض جدولك أنت بس. لا تظهر أي مواعيد لزملاء ولا أي أسعار أو إيرادات.</p>
          </div>
        </div>
      </div>
    </>
  );
}
