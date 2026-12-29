import { useStore } from "../store";
import { toArabicDate, toArabicTime, toArabicDigits } from "../../../core/src";

/** A full day does not refuse the patient: staff see who is waiting and move her in when a slot frees. */
export default function Waitlist() {
  const store = useStore();
  const rows = store.waitlist;
  return (
    <>
      <div className="topbar">
        <div><h1>قائمة الانتظار</h1>
          <div className="sub">{toArabicDigits(rows.length)} في الانتظار · الأقدم أولاً</div></div>
        <div className="grow" />
      </div>
      <div className="content">
        <div className="card">
          {rows.length === 0 ? <div className="empty-cell">لا أحد في قائمة الانتظار الآن.</div> : null}
          <div className="svc-list">
            {rows.map((w) => {
              const free = store.slotsFor(w.doctorId, w.date).filter((s) => s.available).length;
              return (
                <div className="svc-row" key={w.id}>
                  <div className="svc-main">
                    <div className="svc-name">{w.patientNameAr}</div>
                    <div className="svc-meta">
                      <span dir="ltr">{w.patientPhone}</span> · {store.serviceName(w.serviceId)} · {store.doctorName(w.doctorId)} · {toArabicDate(w.date)} · أُضيفت {toArabicTime(new Date(w.addedAt).toTimeString().slice(0, 5))}
                    </div>
                  </div>
                  <span className={`badge ${free ? "sky" : "grey"}`}>{free ? `${toArabicDigits(free)} متاح` : "مكتمل"}</span>
                  <div className="row-actions">
                    <button className="btn gold sm" onClick={() => store.promoteFromWaitlist(w.id)}>موعد</button>
                    <button className="btn sm ghost" onClick={() => store.removeFromWaitlist(w.id)}>حذف</button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="tiny">عند توفّر موعد عند الطبيبة، زر «موعد» ينقل المريضة إلى أول وقت متاح في اليوم نفسه.</div>
      </div>
    </>
  );
}
