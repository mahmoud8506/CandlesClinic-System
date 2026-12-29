import { Avatar } from "../components/Avatar";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../store";
import { toArabicDate, toArabicTime, todayIso, WEEKDAYS_AR, toArabicNumber } from "../../../core/src";
import { waLink } from "../lib/format";
import { Confirm, Modal } from "../components/Modal";
import { nextWorkingDays, workingDaySet } from "../lib/schedule";

type Tab = "upcoming" | "past" | "cancelled";

export default function MyAppointments() {
  const store = useStore();
  const [tab, setTab] = useState<Tab>("upcoming");
  const mine = store.appointmentsFor();
  const today = todayIso();
  const [moving, setMoving] = useState<string | null>(null);
  const [moveDate, setMoveDate] = useState("");
  const [moveSlot, setMoveSlot] = useState("");
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [rating, setRating] = useState<string | null>(null);
  const [stars, setStars] = useState(5);
  const [note, setNote] = useState("");
  const clinicPhone = store.seed.branches[0]?.phone ?? "";

  // A cancelled booking stays on her page marked «ملغي», but it is never part of
  // the upcoming list again.
  const upcoming = mine.filter((a) => a.status !== "CANCELLED" && a.status !== "COMPLETED" && a.status !== "NO_SHOW" && a.appointmentDate >= today);
  const past = mine.filter((a) => a.status === "COMPLETED" || a.status === "NO_SHOW" || (a.appointmentDate < today && a.status !== "CANCELLED"));
  const cancelled = mine.filter((a) => a.status === "CANCELLED");
  const shown = tab === "upcoming" ? upcoming : tab === "past" ? past : cancelled;

  const TABS: { id: Tab; label: string; count: number }[] = [
    { id: "upcoming", label: "القادمة", count: upcoming.length },
    { id: "past", label: "السابقة", count: past.length },
    { id: "cancelled", label: "الملغاة", count: cancelled.length },
  ];

  const movingAppt = mine.find((a) => a.id === moving);
  const days = nextWorkingDays(
    workingDaySet(movingAppt ? (store.doctorSchedule(movingAppt.doctorId)?.workingDays as unknown as string) : ""),
    today, 6,
  );
  const activeDay = moveDate || movingAppt?.appointmentDate || days[0];
  const slots = movingAppt ? store.slotsFor(movingAppt.doctorId, activeDay) : [];

  const openMove = (id: string) => {
    const a = mine.find((x) => x.id === id);
    setMoving(id); setMoveDate(a?.appointmentDate ?? days[0]); setMoveSlot(a?.slotTime ?? "");
  };
  const saveMove = () => {
    if (!movingAppt) return;
    if (!moveSlot) { store.notify("اختاري الوقت الجديد"); return; }
    const res = store.updateAppointment(movingAppt.id, { appointmentDate: activeDay, slotTime: moveSlot });
    if (res.ok) setMoving(null);
  };

  return (
    <>
      <div className="topbar"><div><h1>مواعيدي وحجوزاتي</h1></div><div className="grow" /><Link className="btn gold" to="/book">حجز جديد</Link></div>
      <div className="content">
        {upcoming.filter((a) => {
          const when = new Date(`${a.appointmentDate}T${a.slotTime}:00`).getTime() - Date.now();
          return when > 0 && when <= 24 * 3600 * 1000;
        }).map((a) => (
          <div className="card soft" key={`soon-${a.id}`} style={{ borderColor: "#EBD9AE", background: "#FDF6E7" }}>
            <b style={{ fontSize: 13 }}>موعدك خلال ٢٤ ساعة</b>
            <div className="tiny" style={{ marginTop: 4 }}>
              {toArabicDate(a.appointmentDate)} · {toArabicTime(a.slotTime)} · {store.doctorName(a.doctorId)}
            </div>
            <a className="btn sm gold" style={{ marginTop: 8, display: "inline-block" }} target="_blank" rel="noreferrer"
              href={waLink(clinicPhone, store.whatsappMessage("tpl-reminder", {
                PatientName: a.patientNameAr, DoctorName: store.doctorName(a.doctorId),
                Date: toArabicDate(a.appointmentDate), Time: toArabicTime(a.slotTime),
              }))}>تذكير واتساب</a>
          </div>
        ))}
        <div className="seg">
          {TABS.map((t) => (
            <button key={t.id} className={tab === t.id ? "on" : ""} onClick={() => setTab(t.id)}>{t.label}</button>
          ))}
        </div>

        {shown.length === 0 ? (
          <div className="card">
            {tab === "upcoming" ? "لا توجد مواعيد قادمة — احجزي موعداً جديداً." : tab === "past" ? "لا توجد مواعيد سابقة." : "لا توجد مواعيد ملغاة."}
          </div>
        ) : null}

        {shown.map((a) => {
          const branch = store.seed.branches.find((b) => b.id === a.branchId);
          const doctor = store.seed.doctors.find((d) => d.id === a.doctorId);
          const open = a.status !== "CANCELLED" && a.status !== "COMPLETED" && a.status !== "NO_SHOW";
          return (
            <div key={a.id}>
              <div className="card">
                <div className="row" style={{ gap: 10, alignItems: "flex-start" }}>
                  <Avatar name={doctor?.fullNameAr ?? store.doctorName(a.doctorId)} photo={doctor?.photoUrl} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <b style={{ fontSize: 13 }}>{store.doctorName(a.doctorId)}</b>
                    <div className="tiny">{doctor?.titleAr}</div>
                    <b style={{ fontSize: 13, marginTop: 6, display: "block" }}>{store.serviceName(a.serviceId)}</b>
                    <div className="tiny" style={{ marginTop: 4 }}>🗓 {toArabicDate(a.appointmentDate)} · {toArabicTime(a.slotTime)}</div>
                    <div className="tiny">{branch?.nameAr}{branch ? ` — ${branch.addressAr}` : ""}</div>
                  </div>
                  <span className={`status-pill st-${a.status.toLowerCase()}`}>{store.statusLabel(a.status)}</span>
                </div>
                {open ? (
                  <>
                    <Link className="btn" style={{ marginTop: 10, width: "100%" }} to={`/ticket/${a.bookingCode}`}>▦ عرض كارت QR</Link>
                    <div className="row" style={{ marginTop: 8, gap: 8 }}>
                      <button className="btn half" onClick={() => openMove(a.id)}>تعديل الموعد</button>
                      <button className="btn pink half" onClick={() => setCancelling(a.id)}>إلغاء الحجز</button>
                    </div>
                  </>
                ) : (
                  <>
                    <Link className="btn" style={{ marginTop: 10, width: "100%" }} to={`/ticket/${a.bookingCode}`}>▦ عرض كارت QR</Link>
                    <div className="row" style={{ marginTop: 8, gap: 8, flexWrap: "wrap" }}>
                      <Link className="btn half" to={`/book?service=${a.serviceId}&doctor=${a.doctorId}`}>احجزي تاني</Link>
                      {a.status === "COMPLETED" ? (
                        <button className="btn half gold" onClick={() => { setRating(a.id); setStars(5); setNote(""); }}>قيّم الزيارة</button>
                      ) : null}
                      <a className="btn half" target="_blank" rel="noreferrer"
                        href={waLink(clinicPhone, `شكراً ${store.rules.clinic.nameAr} على الزيارة — ${store.serviceName(a.serviceId)} مع ${store.doctorName(a.doctorId)}.`)}>رسالة شكر واتساب</a>
                    </div>
                  </>
                )}
              </div>
              <div className="tiny" style={{ textAlign: "center", marginTop: 4 }}>
                رقم الحجز <span className="mono" dir="ltr">{a.bookingCode}</span> · {store.appointmentPrice(a)} ج.م
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={!!rating} title="قيّم الزيارة" sub="رأيك يوصل للإدارة ويطوّر الخدمة" onClose={() => setRating(null)}
        footer={<><button className="btn" onClick={() => setRating(null)}>إلغاء</button>
          <button className="btn gold" onClick={() => {
            const a = mine.find((x) => x.id === rating);
            if (!a) return;
            store.addReview({ appointmentId: a.id, doctorId: a.doctorId, serviceId: a.serviceId, patientNameAr: a.patientNameAr, rating: stars, commentAr: note.trim() });
            setRating(null);
          }}>إرسال التقييم</button></>}>
        <div className="row" style={{ gap: 6, justifyContent: "center" }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} className="chip" onClick={() => setStars(n)}
              style={{ fontSize: 20, padding: "4px 10px", background: n <= stars ? "var(--accent)" : "#fff", color: n <= stars ? "#fff" : "var(--muted)" }}>★</button>
          ))}
        </div>
        <div className="tiny" style={{ textAlign: "center", marginTop: 6 }}>{toArabicNumber(stars)} من ٥</div>
        <div className="label" style={{ marginTop: 12 }}>ملاحظتك (اختياري)</div>
        <div className="field"><input value={note} onChange={(e) => setNote(e.target.value)} placeholder="اكتبي رأيك في الخدمة والطبيبة" /></div>
      </Modal>

      <Modal open={!!movingAppt} title="تعديل الموعد" sub={movingAppt ? `${store.serviceName(movingAppt.serviceId)} · ${store.doctorName(movingAppt.doctorId)}` : ""} onClose={() => setMoving(null)}
        footer={<><button className="btn" onClick={() => setMoving(null)}>إلغاء</button><button className="btn gold" onClick={saveMove}>حفظ الموعد</button></>}>
        <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
          {days.map((d) => {
            const dt = new Date(`${d}T00:00:00`);
            return (
              <button key={d} className={`day-chip${activeDay === d ? " on" : ""}`} onClick={() => { setMoveDate(d); setMoveSlot(""); }}>
                <span className="tiny">{WEEKDAYS_AR[dt.getDay()]}</span><b>{dt.getDate()}</b>
              </button>
            );
          })}
        </div>
        <div className="row" style={{ gap: 8, flexWrap: "wrap", marginTop: 12 }}>
          {slots.length === 0 ? <div className="tiny">لا توجد مواعيد متاحة في هذا اليوم.</div> : null}
          {slots.map((s) => (
            <button key={s.slotTime} className={`chip${moveSlot === s.slotTime ? " on" : ""}`} disabled={!s.available && s.slotTime !== movingAppt?.slotTime}
              onClick={() => setMoveSlot(s.slotTime)}>{toArabicTime(s.slotTime)}</button>
          ))}
        </div>
      </Modal>

      <Confirm open={!!cancelling} title="إلغاء الحجز" confirmLabel="تأكيد الإلغاء" danger
        message="هل تريدين إلغاء هذا الموعد؟ سيظل ظاهراً في «الملغاة» ويمكنك الحجز من جديد في أي وقت."
        onConfirm={() => { if (cancelling) { store.setStatus(cancelling, "CANCELLED"); setTab("cancelled"); } }}
        onClose={() => setCancelling(null)} />
    </>
  );
}
