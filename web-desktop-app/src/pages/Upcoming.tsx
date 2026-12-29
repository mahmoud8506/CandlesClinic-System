import { useState } from "react";
import { useStore } from "../store";
import { toArabicDate, toArabicTime, toArabicDigits, weekDates, monthDates } from "../../../core/src";
import { waLink } from "../lib/format";

/** المواعيد القادمة أسبوعيًا وشهريًا، وكل موعد جنبه تأكيد واتساب برسالة من قوالب الواتساب. */
export default function Upcoming() {
  const store = useStore();
  const [mode, setMode] = useState<"week" | "month">("week");
  const today = store.rules.demoDay;

  const dates = (mode === "week" ? weekDates(today) : monthDates(today).dates).filter((d) => d >= today);
  const active = store.seed.appointments.filter(
    (a) => a.status !== "COMPLETED" && a.status !== "CANCELLED" && dates.includes(a.appointmentDate),
  );
  const byDate = (d: string) => active.filter((a) => a.appointmentDate === d).sort((a, b) => a.slotTime.localeCompare(b.slotTime));

  const confirmLink = (a: typeof active[number]) => {
    const branch = store.seed.branches.find((b) => b.id === a.branchId);
    return waLink(a.patientPhone, store.whatsappMessage("tpl-confirm", {
      PatientName: a.patientNameAr,
      DoctorName: store.doctorName(a.doctorId),
      Date: toArabicDate(a.appointmentDate),
      Time: toArabicTime(a.slotTime),
      BranchAddress: branch?.addressAr ?? "",
    }));
  };

  return (
    <>
      <div className="topbar">
        <div><h1>المواعيد القادمة</h1>
          <div className="sub">{toArabicDigits(active.length)} موعداً · {mode === "week" ? "هذا الأسبوع" : "هذا الشهر"}</div></div>
        <div className="grow" />
      </div>
      <div className="content">
        <div className="row" style={{ gap: 8, marginBottom: 10 }}>
          <button className={`chip${mode === "week" ? " on" : ""}`} onClick={() => setMode("week")}>أسبوعي</button>
          <button className={`chip${mode === "month" ? " on" : ""}`} onClick={() => setMode("month")}>شهري</button>
        </div>

        {dates.map((d) => {
          const rows = byDate(d);
          if (rows.length === 0) return null;
          return (
            <div className="card" key={d}>
              <div className="between">
                <div><b style={{ fontSize: 14 }}>{toArabicDate(d)}</b></div>
                <span className="tiny">{toArabicDigits(rows.length)} موعداً</span>
              </div>
              <div className="svc-list" style={{ marginTop: 8 }}>
                {rows.map((a) => (
                  <div className="svc-row appt-card" key={a.id}>
                    <div className="appt-head">
                      <span className="appt-time">{toArabicTime(a.slotTime)}</span>
                      <div className="svc-main">
                        <div className="svc-name">{a.patientNameAr}</div>
                        <div className="svc-meta">{store.serviceName(a.serviceId)} · {store.doctorName(a.doctorId)} · <span className="mono" dir="ltr">{a.bookingCode}</span></div>
                      </div>
                      <span className={`badge ${a.status === "WAITING" ? "amber" : a.status === "IN_PROGRESS" ? "sky" : "green"}`}>{store.statusLabel(a.status)}</span>
                    </div>
                    <div className="appt-foot" style={{ flexWrap: "wrap", gap: 6 }}>
                      <a className="btn sm gold" href={confirmLink(a)} target="_blank" rel="noreferrer">تأكيد واتساب</a>
                      <a className="btn sm" href={`tel:${a.patientPhone.replace(/\s/g, "")}`}>اتصال</a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
        {active.length === 0 ? <div className="card"><div className="empty-cell">لا مواعيد قادمة في هذه الفترة.</div></div> : null}
        <p className="note">«تأكيد واتساب» بيفتح واتساب برسالة التأكيد جاهزة من قوالب الواتساب — مش بيتبعت لوحده، انت اللي تبعتها.</p>
      </div>
    </>
  );
}
