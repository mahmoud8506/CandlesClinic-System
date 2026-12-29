import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useStore, toArabicTime } from "../store";
import { nextWorkingDays, workingDaySet } from "../lib/schedule";
import { Back } from "../components/Back";

/** حجز الباقة والموعد — the approved sheet: branch, doctor, date chips, times, payment. */
export default function OfferBooking() {
  const store = useStore();
  const nav = useNavigate();
  const { id = "" } = useParams();
  const offer = store.seed.offers.find((o) => o.id === id);
  // The package names its service, so only the doctors who give it are offered —
  // the same rule as the single-appointment flow. Older offers with no service keep all.
  const linkedService = offer?.serviceId ?? null;
  const offering = linkedService ? store.seed.doctorServices.filter((x) => x.serviceId === linkedService).map((x) => x.doctorId) : [];
  const doctors = store.seed.doctors.filter((d) => d.isActive && (!offering.length || offering.includes(d.id)));
  const [doctorId, setDoctorId] = useState(doctors[0]?.id ?? "");
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState("");
  const branch = store.seed.branches.find((b) => b.id === (doctors.find((d) => d.id === doctorId)?.branchId));

  if (!offer) return <div className="content"><div className="card">العرض غير موجود.</div></div>;

  // The days offered are the chosen doctor's own working days, and the nearest of them
  // is preselected — the same rule as the single-appointment flow.
  const workingDays = workingDaySet(store.doctorSchedule(doctorId)?.workingDays as unknown as string);
  const days = nextWorkingDays(workingDays, store.rules.demoDay, 6);
  const activeDate = date && days.includes(date) ? date : (days[0] ?? store.rules.demoDay);
  // A package opened after another one must not keep the previous doctor or day.
  useEffect(() => {
    if (doctors.length && !doctors.some((d) => d.id === doctorId)) {
      setDoctorId(doctors[0].id);
      setDate("");
      setSlot("");
    }
  }, [doctors, doctorId]);
  const slots = store.slotsFor(doctorId, activeDate).filter((s) => s.available);
  const actor = store.actor;

  const confirm = () => {
    if (!slot) { store.notify("اختاري الموعد أولاً"); return; }
    const pkg = store.buyPackage({
      offerId: offer.id, doctorId, date: activeDate, slotTime: slot,
      patientNameAr: actor?.displayNameAr ?? "حساب",
      patientPhone: (actor as unknown as { phone?: string })?.phone ?? "",
    });
    if (pkg) { store.notify("تم تأكيد حجز الباقة"); nav("/packages"); }
  };

  return (
    <>
      <div className="topbar"><Back to={`/offers/${offer.id}`} /><div><h1>حجز الباقة والموعد</h1></div></div>
      <div className="content">
        <div className="card"><div className="row" style={{ justifyContent: "space-between" }}>
          <b style={{ fontSize: 13 }}>{offer.titleAr}</b><b style={{ fontSize: 13 }}>{offer.priceEgp} ج.م</b>
        </div></div>

        <div className="card">
          <div className="card-head"><h2>اختاري الفرع</h2></div>
          <div className="field tiny">{branch?.nameAr ?? "الفرع الرئيسي"} · {branch?.addressAr ?? ""}</div>
        </div>

        <div className="card">
          <div className="card-head"><h2>اختاري الطبيب المختص</h2></div>
          {doctors.map((d) => (
            <button key={d.id} className={`pick-row${doctorId === d.id ? " on" : ""}`} onClick={() => { setDoctorId(d.id); setSlot(""); setDate(""); }}>
              <span className="avatar" style={{ width: 34, height: 34, fontSize: 13 }}>{d.fullNameAr.replace("د. ", "").charAt(0)}</span>
              <span style={{ flex: 1, textAlign: "right" }}>
                <b style={{ fontSize: 12.5, display: "block" }}>{d.fullNameAr}</b>
                <span className="tiny">{d.titleAr}</span>
              </span>
              <span className={`radio${doctorId === d.id ? " on" : ""}`} aria-hidden />
            </button>
          ))}
        </div>

        <div className="card">
          <div className="card-head"><h2>اختاري الموعد</h2></div>
          <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
            {days.map((d) => {
              const dt = new Date(`${d}T00:00:00`);
              return (
                <button key={d} className={`day-chip${activeDate === d ? " on" : ""}`} onClick={() => { setDate(d); setSlot(""); }}>
                  <span className="tiny">{["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"][dt.getDay()]}</span>
                  <b>{dt.getDate()}</b>
                </button>
              );
            })}
          </div>
          <div className="row" style={{ gap: 8, flexWrap: "wrap", marginTop: 10 }}>
            {slots.length === 0 ? <div className="tiny">لا توجد مواعيد متاحة في هذا اليوم.</div> : null}
            {slots.map((s) => (
              <button key={s.slotTime} className={`chip${slot === s.slotTime ? " on" : ""}`} onClick={() => setSlot(s.slotTime)}>{toArabicTime(s.slotTime)}</button>
            ))}
          </div>
        </div>

        <button className="btn gold" style={{ width: "100%" }} onClick={confirm}>تأكيد حجز الباقة</button>
      </div>
    </>
  );
}
