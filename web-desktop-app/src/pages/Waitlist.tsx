import { useStore } from "../store";
import { toArabicDate, toArabicTime, toArabicDigits } from "../../../core/src";
import { waLink, telLink } from "../lib/format";

const CONTACT_AR: { key: "NEW" | "CALLED" | "REPLIED" | "NO_ANSWER"; label: string }[] = [
  { key: "NEW", label: "منتظرة" },
  { key: "CALLED", label: "تم الاتصال" },
  { key: "REPLIED", label: "ردت" },
  { key: "NO_ANSWER", label: "لم ترد" },
];

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** A full day does not refuse the patient: staff see who is waiting and move her in when a slot frees. */
export default function Waitlist() {
  const store = useStore();
  const rows = store.waitlist;
  const canEdit = store.canAction("waitlist.manage", "edit");
  const canDelete = store.canAction("waitlist.manage", "delete");

  /* آخر موعد اتلغى ولسه في يومه أو بعده — أول واحدة في القائمة هي اللي تتكلم معاها. */
  const freed = store.seed.appointments
    .filter((a) => a.status === "CANCELLED" && a.appointmentDate >= store.rules.demoDay)
    .sort((a, b) => (b.updatedAt ?? b.appointmentDate).localeCompare(a.updatedAt ?? a.appointmentDate))[0];
  const first = rows[0];
  const offerMessage = freed && first
    ? store.whatsappMessage("tpl-waitlist-open", {
      PatientName: first.patientNameAr,
      DoctorName: store.doctorName(freed.doctorId),
      Date: toArabicDate(freed.appointmentDate),
      Time: toArabicTime(freed.slotTime),
    })
    : "";

  return (
    <>
      <div className="topbar">
        <div><h1>قائمة الانتظار</h1>
          <div className="sub">{toArabicDigits(rows.length)} في الانتظار · الأقدم أولاً</div></div>
        <div className="grow" />
      </div>
      <div className="content">
        {freed && first ? (
          <div className="card" style={{ borderColor: "var(--gold, #C88C5E)", background: "#FFFCF7" }}>
            <div className="between" style={{ alignItems: "flex-start", gap: 10 }}>
              <div style={{ minWidth: 0 }}>
                <b style={{ fontSize: 13 }}>موعد اتلغى — فيه مكان فاضي</b>
                <div className="tiny" style={{ marginTop: 4 }}>
                  {store.doctorName(freed.doctorId)} · {toArabicDate(freed.appointmentDate)} · {toArabicTime(freed.slotTime)}
                </div>
                <div className="svc-name" style={{ marginTop: 8, fontSize: 13 }}>أول واحدة في القائمة: {first.patientNameAr}</div>
                <div className="svc-meta"><span dir="ltr">{first.patientPhone}</span> · {store.serviceName(first.serviceId)}</div>
              </div>
            </div>
            <div className="row-actions" style={{ marginTop: 10, flexWrap: "wrap" }}>
              <a className="btn sm gold" href={waLink(first.patientPhone, offerMessage)} target="_blank" rel="noreferrer">أبلغها واتساب</a>
              <a className="btn sm" href={telLink(first.patientPhone)}>اتصال</a>
              <button className="btn sm" disabled={!canEdit} onClick={() => store.promoteFromWaitlist(first.id)}>احجزها المكان</button>
            </div>
          </div>
        ) : null}

        <div className="card">
          {rows.length === 0 ? <div className="empty-cell">لا أحد في قائمة الانتظار الآن.</div> : null}
          <div className="svc-list">
            {rows.map((w, i) => {
              const free = store.slotsFor(w.doctorId, w.date).filter((s) => s.available).length;
              const longWait = Date.now() - new Date(w.addedAt).getTime() > WEEK_MS;
              const contact = w.contactStatus ?? "NEW";
              return (
                <div className="svc-row appt-card" key={w.id}>
                  <div className="appt-head">
                    <span className="appt-time">{toArabicDigits(i + 1)}</span>
                    <div className="svc-main">
                      <div className="svc-name">{w.patientNameAr}</div>
                      <div className="svc-meta">
                        <span dir="ltr">{w.patientPhone}</span> · {store.serviceName(w.serviceId)} · {store.doctorName(w.doctorId)} · {toArabicDate(w.date)} · {w.preferredTime === "EVENING" ? "مساء" : w.preferredTime === "MORNING" ? "صباح" : "أي وقت"} · أُضيفت {toArabicTime(new Date(w.addedAt).toTimeString().slice(0, 5))}
                      </div>
                    </div>
                    <div className="col" style={{ gap: 4, alignItems: "flex-end" }}>
                      <span className={`badge ${free ? "sky" : "grey"}`}>{free ? `${toArabicDigits(free)} متاح` : "مكتمل"}</span>
                      {longWait ? <span className="badge amber">منتظرة أكتر من أسبوع</span> : null}
                    </div>
                  </div>
                  <div className="appt-foot" style={{ flexWrap: "wrap", gap: 6 }}>
                    {CONTACT_AR.map((c) => (
                      <button key={c.key} className={`chip${contact === c.key ? " on" : ""}`} disabled={!canEdit}
                        style={{ padding: "6px 10px", fontSize: 11 }}
                        onClick={() => store.setWaitlistContact(w.id, c.key)}>{c.label}</button>
                    ))}
                    <div className="grow" />
                    <button className="btn sm" disabled={!canEdit || i === 0} onClick={() => store.moveWaitlist(w.id, -1)} aria-label="قدّمها">▲</button>
                    <button className="btn sm" disabled={!canEdit || i === rows.length - 1} onClick={() => store.moveWaitlist(w.id, 1)} aria-label="أخّرها">▼</button>
                    <a className="btn sm" href={waLink(w.patientPhone, offerMessage || store.whatsappMessage("tpl-waitlist-open", { PatientName: w.patientNameAr, DoctorName: store.doctorName(w.doctorId), Date: toArabicDate(w.date), Time: "" }))} target="_blank" rel="noreferrer">واتساب</a>
                    <button className="btn sm gold" disabled={!canEdit} onClick={() => store.promoteFromWaitlist(w.id)}>موعد</button>
                    <button className="btn sm danger-outline" disabled={!canDelete} onClick={() => store.removeFromWaitlist(w.id)}>حذف</button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="tiny">الترتيب بالأقدم، و«▲▼» تقدّم وتأخّر يدوي. أول ما حد يحجز، اسمه يخرج من القائمة لوحده. عند توفّر موعد، زر «موعد» ينقلها لأول وقت متاح في اليوم نفسه.</div>
      </div>
    </>
  );
}
