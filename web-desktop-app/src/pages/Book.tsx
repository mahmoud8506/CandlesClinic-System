import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useStore } from "../store";
import { toArabicDate, toArabicTime, WEEKDAYS_AR } from "../../../core/src";

function nextDays(from: string, count: number): string[] {
  const [y, m, d] = from.split("-").map(Number);
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(Date.UTC(y, m - 1, d + i));
    return date.toISOString().slice(0, 10);
  });
}

export default function Book() {
  const store = useStore();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const departments = [...store.seed.departments].filter((d) => d.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  const serviceParam = params.get("service");
  const serviceParamDept = serviceParam ? store.seed.services.find((s) => s.id === serviceParam)?.departmentId : undefined;
  const [deptId, setDeptId] = useState(params.get("dept") ?? serviceParamDept ?? departments[0]?.id ?? "");
  const services = store.seed.services.filter((s) => s.departmentId === deptId && s.isActive);
  const [serviceId, setServiceId] = useState(serviceParam ?? services[0]?.id ?? "");
  const doctors = store.seed.doctors.filter((d) => d.departmentId === deptId && d.isActive);
  const [doctorId, setDoctorId] = useState(params.get("doctor") ?? doctors[0]?.id ?? "");
  const days = useMemo(() => nextDays(store.rules.demoDay, 7), [store.rules.demoDay]);
  const [date, setDate] = useState(store.rules.demoDay);
  const slots = store.slotsFor(doctorId, date);
  const [slot, setSlot] = useState(params.get("slot") ?? "");
  const [name, setName] = useState("مريم أحمد");
  const [phone, setPhone] = useState("01000000001");
  const [password, setPassword] = useState("");

  const chosenService = store.seed.services.find((s) => s.id === serviceId);
  const chosenDoctor = store.seed.doctors.find((d) => d.id === doctorId);

  function pickDept(id: string) {
    setDeptId(id);
    const firstService = store.seed.services.find((s) => s.departmentId === id && s.isActive);
    const firstDoctor = store.seed.doctors.find((d) => d.departmentId === id && d.isActive);
    setServiceId(firstService?.id ?? "");
    setDoctorId(firstDoctor?.id ?? "");
    setSlot("");
  }

  function confirm() {
    if (!slot || !serviceId || !doctorId) return;
    const appointment = store.book({
      serviceId, doctorId, date, slotTime: slot, patientNameAr: name, patientPhone: phone,
      password: password.trim() || undefined,
    });
    if (!appointment) { setSlot(""); return; }
    navigate(`/ticket/${appointment.bookingCode}`);
  }

  return (
    <>
      <div className="topbar">
        <div><h1>حجز موعد جديد</h1><div className="sub">اختاري القسم والخدمة والطبيبة والوقت</div></div>
      </div>
      <div className="content">
        <div className="card">
          <div className="between"><b style={{ fontSize: 13 }}>اختاري القسم</b><span className="tiny">حسب القسم</span></div>
          <div className="row wrap" style={{ marginTop: 10 }}>
            {departments.map((d) => (
              <button key={d.id} className={`chip${d.id === deptId ? " on" : ""}`} onClick={() => pickDept(d.id)}>{d.nameAr}</button>
            ))}
          </div>
          <div className="grid g3" style={{ marginTop: 12 }}>
            {services.map((s) => (
              <button key={s.id} className="card" style={{ textAlign: "right", borderColor: s.id === serviceId ? "var(--accent)" : "var(--line)" }} onClick={() => { setServiceId(s.id); setSlot(""); }}>
                <b style={{ fontSize: 12.5 }}>{s.nameAr}</b>
                <div className="tiny" style={{ marginTop: 6 }}>{s.durationMinutes} دقيقة · {s.priceEgp} ج.م</div>
              </button>
            ))}
          </div>
        </div>

        <div className="card">
          <b style={{ fontSize: 13 }}>اختاري الطبيبة</b>
          <div className="grid g2" style={{ marginTop: 10 }}>
            {doctors.map((d) => (
              <button key={d.id} className="card flat" style={{ textAlign: "right", borderColor: d.id === doctorId ? "var(--accent)" : "var(--line)" }} onClick={() => { setDoctorId(d.id); setSlot(""); }}>
                <b style={{ fontSize: 12.5 }}>{d.fullNameAr}</b>
                <div className="tiny" style={{ marginTop: 4 }}>{d.titleAr}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="card">
          <b style={{ fontSize: 13 }}>اختاري التاريخ والوقت</b>
          <div className="row wrap" style={{ marginTop: 10 }}>
            {days.map((d) => {
              const [, , day] = d.split("-");
              const weekday = WEEKDAYS_AR[new Date(d + "T00:00:00Z").getUTCDay()];
              return (
                <button key={d} className={`chip${d === date ? " on" : ""}`} onClick={() => { setDate(d); setSlot(""); }}>
                  <div style={{ fontSize: 10 }}>{weekday}</div>
                  <b>{Number(day)}</b>
                </button>
              );
            })}
          </div>
          <div className="tiny" style={{ marginTop: 12 }}>الأوقات المتاحة — {toArabicDate(date)}</div>
          <div className="row wrap" style={{ marginTop: 8 }}>
            {slots.length === 0 ? <span className="tiny">لا توجد مواعيد في هذا اليوم — الطبيبة لا تعمل فيه.</span> : null}
            {slots.map((s) => (
              <button
                key={s.slotTime}
                disabled={!s.available}
                className={`chip${s.slotTime === slot ? " on" : ""}${s.available ? "" : " taken"}`}
                onClick={() => setSlot(s.slotTime)}
              >
                {toArabicTime(s.slotTime)}
              </button>
            ))}
          </div>
        </div>

        <div className="card">
          <b style={{ fontSize: 13 }}>بيانات المريضة</b>
          <div className="grid g2" style={{ marginTop: 10 }}>
            <div><div className="label">الاسم بالكامل</div><div className="field"><input value={name} onChange={(e) => setName(e.target.value)} /></div></div>
            <div><div className="label">رقم الموبايل</div><div className="field"><input value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" /></div></div>
          </div>
          {store.actor?.role === "PATIENT" ? null : (
            <div style={{ marginTop: 10 }}>
              <div className="label">كلمة مرور لحسابك (اختياري)</div>
              <div className="field"><input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="تختاريها وتسجلي بيها بعدين برقم الموبايل" /></div>
              <div className="tiny">لو سيبتيها فاضية، السكرتيرة تقدر تحطها لك من شاشة المرضى.</div>
            </div>
          )}
        </div>

        <div className="card between">
          <div>
            <div className="tiny">الموعد المختار</div>
            <b style={{ fontSize: 13 }}>{slot ? `${toArabicDate(date)} · ${toArabicTime(slot)}` : "لم يتم اختيار وقت"}</b>
            <div className="tiny">{chosenService?.nameAr} · {chosenDoctor?.fullNameAr}</div>
          </div>
          <div className="row">
            <div style={{ textAlign: "left" }}>
              <div className="tiny">السعر</div>
              <b style={{ fontSize: 18, color: "var(--accent-deep)" }}>{chosenService?.priceEgp ?? 0} ج.م</b>
            </div>
            <button className="btn gold" disabled={!slot} onClick={confirm}>تأكيد الحجز</button>
          </div>
        </div>
      </div>
    </>
  );
}
