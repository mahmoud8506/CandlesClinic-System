import { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../store";
import { toArabicDate, toArabicTime, todayIso } from "../../../core/src";

type Tab = "upcoming" | "past" | "cancelled";

export default function MyAppointments() {
  const store = useStore();
  const [tab, setTab] = useState<Tab>("upcoming");
  const mine = store.appointmentsFor();
  const today = todayIso();

  // A cancelled booking stays on her page marked «ملغي», but it is never part of
  // the upcoming list again.
  const upcoming = mine.filter((a) => a.status !== "CANCELLED" && a.status !== "COMPLETED" && a.appointmentDate >= today);
  const past = mine.filter((a) => a.status === "COMPLETED" || (a.appointmentDate < today && a.status !== "CANCELLED"));
  const cancelled = mine.filter((a) => a.status === "CANCELLED");
  const shown = tab === "upcoming" ? upcoming : tab === "past" ? past : cancelled;

  const TABS: { id: Tab; label: string; count: number }[] = [
    { id: "upcoming", label: "القادمة", count: upcoming.length },
    { id: "past", label: "السابقة", count: past.length },
    { id: "cancelled", label: "الملغاة", count: cancelled.length },
  ];

  return (
    <>
      <div className="topbar"><div><h1>مواعيدي</h1><div className="sub">{upcoming.length} موعد قادم · {mine.length} في الحساب</div></div>
        <div className="grow" /><Link className="btn gold" to="/book">حجز جديد</Link></div>
      <div className="content">
        <div className="card soft">
          <div className="between">
            <div>
              <div className="tiny">بياناتك</div>
              <b style={{ fontSize: 13 }}>{store.actor?.displayNameAr}</b>
              <div className="tiny mono" dir="ltr">{store.seed.patients.find((p) => p.id === store.actor?.id)?.phone ?? ""}</div>
            </div>
            <span className="badge gold">مريضة</span>
          </div>
        </div>

        <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
          {TABS.map((t) => (
            <button key={t.id} className={`chip${tab === t.id ? " on" : ""}`} onClick={() => setTab(t.id)}>
              {t.label} <span className="mono">{t.count}</span>
            </button>
          ))}
        </div>

        {shown.length === 0 ? (
          <div className="card">
            {tab === "upcoming" ? "لا توجد مواعيد قادمة — احجزي موعداً جديداً." : tab === "past" ? "لا توجد مواعيد سابقة." : "لا توجد مواعيد ملغاة."}
          </div>
        ) : null}

        {shown.map((a) => (
          <div className="card" key={a.id}>
            <div className="between">
              <div>
                <b style={{ fontSize: 13 }}>{store.serviceName(a.serviceId)}</b>
                <div className="tiny" style={{ marginTop: 4 }}>{toArabicDate(a.appointmentDate)} · {toArabicTime(a.slotTime)} · {store.doctorName(a.doctorId)}</div>
              </div>
              <span className={`badge ${a.status === "CANCELLED" ? "grey" : a.status === "CONFIRMED" ? "green" : a.status === "COMPLETED" ? "grey" : "amber"}`}>{store.statusLabel(a.status)}</span>
            </div>
            <div className="between" style={{ marginTop: 10 }}>
              <span className="tiny mono">كود الحجز: <b dir="ltr">{a.bookingCode}</b></span>
              <div className="row">
                <Link className="btn sm" to={`/ticket/${a.bookingCode}`}>كارت الحجز</Link>
                {a.status !== "CANCELLED" && a.status !== "COMPLETED" ? (
                  <button className="btn sm" onClick={() => { store.setStatus(a.id, "CANCELLED"); store.notify("تم إلغاء الموعد"); setTab("cancelled"); }}>إلغاء</button>
                ) : null}
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
