import { useMemo, useState } from "react";
import { useStore } from "../store";
import { Avatar } from "../components/Avatar";
import { toArabicDate, toArabicDigits, toArabicTime, todayIso, WEEKDAYS_AR } from "../../../core/src";

type DayWindow = { startTime: string; endTime: string; breakStart?: string; breakEnd?: string; slotDurationMinutes?: number };

/** جدول المواعيد: صفحة الطبيب الثانية — أيام حضوره، ولكل يوم مواعيده هو. */
export default function DoctorSchedule() {
  const store = useStore();
  const me = store.seed.doctors.find((d) => d.id === store.actor?.doctorId);
  const schedule = store.doctorSchedule(store.actor?.doctorId ?? "");
  const slots = store.slotsFor(store.actor?.doctorId ?? "", store.rules.demoDay);
  const free = slots.filter((s) => s.available).length;

  const workingDays = useMemo<number[]>(() => {
    if (!schedule) return [];
    return Array.isArray(schedule.workingDays)
      ? schedule.workingDays
      : String(schedule.workingDays).split(",").map((d) => Number(d.trim())).filter((n) => !Number.isNaN(n));
  }, [schedule]);

  /** Every day starts from the schedule's own window; a day with its own values overrides it. */
  const base: DayWindow = {
    startTime: schedule?.startTime ?? "10:00",
    endTime: schedule?.endTime ?? "17:00",
    breakStart: schedule?.breakStart,
    breakEnd: schedule?.breakEnd,
    slotDurationMinutes: schedule?.slotDurationMinutes ?? 30,
  };
  const [days, setDays] = useState<number[]>(workingDays);
  const [windows, setWindows] = useState<Record<string, DayWindow>>(() => ({ ...(schedule?.perDay ?? {}) }));
  const [openDay, setOpenDay] = useState<number | null>(null);

  const winOf = (d: number): DayWindow => ({ ...base, ...(windows[String(d)] ?? {}) });

  const toggleDay = (d: number) => {
    setDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort()));
    setOpenDay(d);
  };

  const setWin = (d: number, patch: Partial<DayWindow>) => {
    setWindows((prev) => ({ ...prev, [String(d)]: { ...winOf(d), ...patch } }));
  };

  const save = () => {
    const first = days.length ? winOf(days[0]) : base;
    store.upsertSchedule(store.actor?.doctorId ?? "", {
      workingDays: days.join(","),
      startTime: first.startTime,
      endTime: first.endTime,
      breakStart: first.breakStart,
      breakEnd: first.breakEnd,
      slotDurationMinutes: first.slotDurationMinutes ?? base.slotDurationMinutes ?? 30,
      perDay: Object.fromEntries(days.map((d) => [String(d), winOf(d)])),
    });
    store.notify("تم حفظ جدول الأسبوع");
  };

  const copyToAll = (d: number) => {
    const w = winOf(d);
    setWindows(Object.fromEntries(days.map((x) => [String(x), { ...w }])));
  };

  if (!store.can("appointments.viewOwn")) {
    return <div className="content"><div className="card">هذه الشاشة للطبيب فقط.</div></div>;
  }

  return (
    <>
      <div className="topbar doc-top">
        <div className="doc-id">
          <Avatar name={me?.fullNameAr ?? ""} photo={me?.photoUrl} size={38} />
          <div className="doc-id-txt">
            <h1>جدول المواعيد</h1>
            <div className="sub">{me?.fullNameAr} · {me?.titleAr}</div>
          </div>
        </div>
        <div className="grow" />
        <span className="badge gold">جدولي فقط</span>
      </div>

      <div className="content">
        <div className="card">
          <div className="card-head"><h2>أيام الحضور</h2><div className="grow" /><span className="badge">{toArabicDigits(days.length)} أيام</span></div>
          <div className="row wrap" style={{ marginTop: 4 }}>
            {WEEKDAYS_AR.map((d, i) => (
              <button key={d} className={`chip${days.includes(i) ? " on" : ""}`} style={{ padding: "7px 11px", fontSize: 11.5 }}
                onClick={() => toggleDay(i)}>{d}</button>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-head"><h2>مواعيد كل يوم</h2></div>
          <div className="svc-list">
            {days.length === 0 ? (
              <div className="empty-state">
                <div className="glyph"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 3v4M16 3v4M3 11h18" /></svg></div>
                <b>لا أيام حضور</b>
                <span>اختر يومًا من الأعلى ليظهر هنا بمواعيده.</span>
              </div>
            ) : days.map((d) => {
              const w = winOf(d);
              const isOpen = openDay === d;
              return (
                <div className="svc-row appt-card" key={d}>
                  <div className="appt-head">
                    <span className="appt-time">{WEEKDAYS_AR[d]}</span>
                    <div className="svc-main">
                      <div className="svc-name">{toArabicTime(w.startTime)} — {toArabicTime(w.endTime)}</div>
                      <div className="svc-meta">
                        {toArabicDigits(w.slotDurationMinutes ?? 30)} دقيقة للموعد
                        {w.breakStart && w.breakEnd ? ` · راحة ${toArabicTime(w.breakStart)} — ${toArabicTime(w.breakEnd)}` : ""}
                      </div>
                    </div>
                    <span className={`badge ${windows[String(d)] ? "gold" : "grey"}`}>{windows[String(d)] ? "مخصص" : "الأساسي"}</span>
                  </div>
                  <div className="appt-foot">
                    <button className="btn sm" onClick={() => setOpenDay(isOpen ? null : d)}>{isOpen ? "إغلاق" : "تعديل اليوم"}</button>
                    <div className="row-actions">
                      <button className="btn sm ghost" onClick={() => { toggleDay(d); }}>إيقاف اليوم</button>
                    </div>
                  </div>
                  {isOpen ? (
                    <div style={{ marginTop: 10, display: "grid", gap: 8 }}>
                      <div className="two" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                        <label className="field"><span className="tiny">من</span><input type="time" value={w.startTime} onChange={(e) => setWin(d, { startTime: e.target.value })} /></label>
                        <label className="field"><span className="tiny">إلى</span><input type="time" value={w.endTime} onChange={(e) => setWin(d, { endTime: e.target.value })} /></label>
                        <label className="field"><span className="tiny">راحة من</span><input type="time" value={w.breakStart ?? ""} onChange={(e) => setWin(d, { breakStart: e.target.value })} /></label>
                        <label className="field"><span className="tiny">راحة إلى</span><input type="time" value={w.breakEnd ?? ""} onChange={(e) => setWin(d, { breakEnd: e.target.value })} /></label>
                      </div>
                      <label className="field"><span className="tiny">مدة الموعد (دقيقة)</span>
                        <input type="number" min={5} step={5} value={w.slotDurationMinutes ?? 30}
                          onChange={(e) => setWin(d, { slotDurationMinutes: Number(e.target.value) })} />
                      </label>
                      <button className="btn sm ghost" onClick={() => copyToAll(d)}>نسخ مواعيد هذا اليوم إلى كل الأيام</button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
          {days.length ? <button className="btn gold" style={{ marginTop: 12, width: "100%" }} onClick={save}>حفظ جدول الأسبوع</button> : null}
        </div>

        <div className="card">
          <div className="card-head"><h2>المواعيد المتاحة اليوم</h2></div>
          <div className="card soft">
            <div className="tiny">المتاح من إجمالي مواعيد اليوم</div>
            <b style={{ fontSize: 22 }}>{toArabicDigits(free)} من {toArabicDigits(slots.length)}</b>
          </div>
          <div className="row wrap" style={{ marginTop: 10 }}>
            {slots.map((s) => (
              <span key={s.slotTime} className={`chip${s.available ? " on" : ""}`} style={{ padding: "5px 8px", fontSize: 11 }}>{toArabicTime(s.slotTime)}</span>
            ))}
          </div>
          <p className="note" style={{ marginTop: 10 }}>جدولك أنت فقط. مواعيد كل يوم تظهر للمريضة في الحجز حسب اليوم اللي تختاره، واليوم المخصص ياخد مواعيده هو لا مواعيد الجدول العام. التاريخ: {toArabicDate(todayIso())}.</p>
        </div>
      </div>
    </>
  );
}
