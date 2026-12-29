import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useStore } from "../store";
import { toArabicDate, toArabicTime, toArabicDigits, toArabicNumber, WEEKDAYS_AR } from "../../../core/src";
import { nextWorkingDays, workingDaySet } from "../lib/schedule";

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
  // Only the doctors who actually give the chosen service: the service and the doctor
  // lists must never disagree.
  const offering = store.seed.doctorServices.filter((x) => x.serviceId === serviceId).map((x) => x.doctorId);
  const deptDoctors = store.seed.doctors.filter((d) => d.departmentId === deptId && d.isActive);
  const doctors = offering.length ? deptDoctors.filter((d) => offering.includes(d.id)) : deptDoctors;
  const [doctorId, setDoctorId] = useState(params.get("doctor") ?? doctors[0]?.id ?? "");
  // The day list is the chosen doctor's own working days, and the first of them is preselected.
  const workingDays = workingDaySet(store.doctorSchedule(doctorId)?.workingDays as unknown as string);
  const days = useMemo(
    () => nextWorkingDays(workingDays, store.rules.demoDay, 8),
    [store.rules.demoDay, doctorId, store.seed.doctorSchedules],
  );
  const [date, setDate] = useState(days[0] ?? store.rules.demoDay);
  /* التصفح: بالقسم زي الأول، أو بالخدمة مباشرة، أو بالطبيب. */
  const [browse, setBrowse] = useState<"dept" | "service" | "doctor">(params.get("doctor") ? "doctor" : serviceParam ? "service" : "dept");

  // A link that carries a service or a doctor (from the service page, the doctor file or
  // a package) wins over whatever this screen was showing before.
  const paramKey = params.toString();
  useEffect(() => {
    const svc = params.get("service");
    if (svc && store.seed.services.some((x) => x.id === svc)) {
      const svcDept = store.seed.services.find((x) => x.id === svc)?.departmentId;
      if (svcDept) setDeptId(svcDept);
      setServiceId(svc);
      setSlot("");
      setDate(store.rules.demoDay);
    }
    const doc = params.get("doctor");
    if (doc && store.seed.doctors.some((x) => x.id === doc)) setDoctorId(doc);
  }, [paramKey]);

  // A doctor or service change can invalidate the chosen day, or the doctor herself.
  useEffect(() => {
    if (doctors.length && !doctors.some((d) => d.id === doctorId)) setDoctorId(doctors[0].id);
  }, [doctors, doctorId]);
  useEffect(() => {
    if (days.length && !days.includes(date)) { setDate(days[0]); setSlot(""); }
  }, [days, date]);
  const slots = store.slotsFor(doctorId, date);
  const [slot, setSlot] = useState(params.get("slot") ?? "");
  const [name, setName] = useState("مريم أحمد");
  const [phone, setPhone] = useState("01000000001");
  const [password, setPassword] = useState("");

  const allServices = store.seed.services.filter((x) => x.isActive);
  const allDoctors = store.seed.doctors.filter((d) => d.isActive);
  /* في وضع الطبيبة: الخدمات اللي هي بتقدمها بس. */
  const doctorServiceIds = store.seed.doctorServices.filter((x) => x.doctorId === doctorId).map((x) => x.serviceId);
  const chosenService = store.seed.services.find((s) => s.id === serviceId);
  // The admin's two switches; both default off for the patient.
  const isPatient = store.actor?.role === "PATIENT";
  const showPrice = !isPatient || store.settings.showPriceToPatient;
  const showDuration = !isPatient || store.settings.showDurationToPatient;
  const dayFull = slots.length > 0 && slots.every((s) => !s.available);
  const alternatives = dayFull ? store.alternativesFor(serviceId, doctorId, date) : [];
  const chosenDoctor = store.seed.doctors.find((d) => d.id === doctorId);

  function pickService(id: string) {
    const svc = store.seed.services.find((x) => x.id === id);
    if (!svc) return;
    setDeptId(svc.departmentId);
    setServiceId(id);
    const firstDoctor = store.seed.doctors.find((d) => d.isActive && store.seed.doctorServices.some((x) => x.serviceId === id && x.doctorId === d.id));
    if (firstDoctor) setDoctorId(firstDoctor.id);
    setSlot("");
    setDate(store.rules.demoDay);
  }

  function pickDoctor(id: string) {
    const doc = store.seed.doctors.find((d) => d.id === id);
    if (!doc) return;
    setDoctorId(id);
    setDeptId(doc.departmentId);
    const svc = store.seed.doctorServices.filter((x) => x.doctorId === id)
      .map((x) => store.seed.services.find((s) => s.id === x.serviceId && s.isActive))
      .find(Boolean);
    if (svc) setServiceId(svc.id);
    setSlot("");
    setDate(store.rules.demoDay);
  }

  function pickDept(id: string) {
    setDeptId(id);
    const firstService = store.seed.services.find((s) => s.departmentId === id && s.isActive);
    const firstDoctor = store.seed.doctors.find((d) => d.departmentId === id && d.isActive);
    setServiceId(firstService?.id ?? "");
    setDoctorId(firstDoctor?.id ?? "");
    setSlot("");
    setDate(store.rules.demoDay);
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
          <div className="between">
            <b style={{ fontSize: 13 }}>{browse === "doctor" ? "اختاري الطبيبة" : browse === "service" ? "اختاري الخدمة" : "اختاري القسم"}</b>
            <span className="tiny">{browse === "doctor" ? "حسب الطبيب" : browse === "service" ? "حسب الخدمة" : "حسب القسم"}</span>
          </div>
          <div className="row wrap" style={{ marginTop: 10 }}>
            <button className={`chip${browse === "dept" ? " on" : ""}`} onClick={() => setBrowse("dept")}>القسم</button>
            <button className={`chip${browse === "service" ? " on" : ""}`} onClick={() => setBrowse("service")}>الخدمة</button>
            <button className={`chip${browse === "doctor" ? " on" : ""}`} onClick={() => setBrowse("doctor")}>الطبيب</button>
          </div>

          {browse === "dept" ? (
            <>
              <div className="row wrap" style={{ marginTop: 10 }}>
                {departments.map((d) => (
                  <button key={d.id} className={`chip${d.id === deptId ? " on" : ""}`} onClick={() => pickDept(d.id)}>{d.nameAr}</button>
                ))}
              </div>
              <div className="grid g3" style={{ marginTop: 12 }}>
                {services.map((s) => (
                  <button key={s.id} className="card" style={{ textAlign: "right", borderColor: s.id === serviceId ? "var(--accent)" : "var(--line)" }} onClick={() => { setServiceId(s.id); setSlot(""); setDate(store.rules.demoDay); }}>
                    <b style={{ fontSize: 12.5 }}>{s.nameAr}</b>
                    {s.id === serviceId ? <span className="badge gold" style={{ marginTop: 6 }}>مختارة</span> : null}
                    <div className="tiny" style={{ marginTop: 6 }}>
                      {[showDuration ? `${s.durationMinutes} دقيقة` : null, showPrice ? `${s.priceEgp} ج.م` : null].filter(Boolean).join(" · ")}
                    </div>
                  </button>
                ))}
              </div>
            </>
          ) : null}

          {browse === "service" ? (
            <div className="grid g2" style={{ marginTop: 12 }}>
              {allServices.map((s) => (
                <button key={s.id} className="card" style={{ textAlign: "right", borderColor: s.id === serviceId ? "var(--accent)" : "var(--line)" }} onClick={() => pickService(s.id)}>
                  <b style={{ fontSize: 12.5 }}>{s.nameAr}</b>
                  {s.id === serviceId ? <span className="badge gold" style={{ marginTop: 6 }}>مختارة</span> : null}
                  <div className="tiny" style={{ marginTop: 4 }}>{store.seed.departments.find((d) => d.id === s.departmentId)?.nameAr}</div>
                  <div className="tiny" style={{ marginTop: 4 }}>
                    {[showDuration ? `${s.durationMinutes} دقيقة` : null, showPrice ? `${s.priceEgp} ج.م` : null].filter(Boolean).join(" · ")}
                  </div>
                </button>
              ))}
            </div>
          ) : null}

          {browse === "doctor" ? (
            <div className="grid g2" style={{ marginTop: 12 }}>
              {allDoctors.map((d) => (
                <button key={d.id} className="card flat" style={{ textAlign: "right", borderColor: d.id === doctorId ? "var(--accent)" : "var(--line)" }} onClick={() => pickDoctor(d.id)}>
                  <b style={{ fontSize: 12.5 }}>{d.fullNameAr}</b>
                  {d.id === doctorId ? <span className="badge gold" style={{ marginTop: 6 }}>مختارة</span> : null}
                  <div className="tiny" style={{ marginTop: 4 }}>{d.titleAr}</div>
                  <div className="tiny" style={{ marginTop: 4 }}>{store.seed.departments.find((x) => x.id === d.departmentId)?.nameAr}</div>
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="card soft">
          <div className="between">
            <span className="tiny">اختيارك</span>
            <span className="tiny">{browse === "doctor" ? "تصفح بالطبيب" : browse === "service" ? "تصفح بالخدمة" : "تصفح بالقسم"}</span>
          </div>
          <div style={{ marginTop: 6, fontSize: 13, fontWeight: 800 }}>{chosenService?.nameAr ?? "اختاري خدمة"}</div>
          <div className="tiny" style={{ marginTop: 4 }}>
            {[chosenDoctor?.fullNameAr, toArabicDate(date), slot ? toArabicTime(slot) : "لم يتم اختيار وقت",
              showPrice && chosenService ? `${toArabicNumber(chosenService.priceEgp)} ج.م` : null].filter(Boolean).join(" · ")}
          </div>
        </div>

        {browse === "doctor" ? (
          <div className="card">
            <div className="between"><b style={{ fontSize: 13 }}>خدمات {chosenDoctor?.fullNameAr}</b><span className="tiny">{toArabicDigits(services.filter((s) => !doctorServiceIds.length || doctorServiceIds.includes(s.id)).length)} خدمة</span></div>
            <div className="grid g3" style={{ marginTop: 10 }}>
              {(doctorServiceIds.length ? allServices.filter((s) => doctorServiceIds.includes(s.id)) : services).map((s) => (
                <button key={s.id} className="card" style={{ textAlign: "right", borderColor: s.id === serviceId ? "var(--accent)" : "var(--line)" }} onClick={() => { setServiceId(s.id); setSlot(""); }}>
                  <b style={{ fontSize: 12.5 }}>{s.nameAr}</b>
                  <div className="tiny" style={{ marginTop: 6 }}>
                    {[showDuration ? `${s.durationMinutes} دقيقة` : null, showPrice ? `${s.priceEgp} ج.م` : null].filter(Boolean).join(" · ")}
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
        <div className="card">
          <b style={{ fontSize: 13 }}>اختاري الطبيبة</b>
          <div className="grid g2" style={{ marginTop: 10 }}>
            {doctors.map((d) => (
              <button key={d.id} className="card flat" style={{ textAlign: "right", borderColor: d.id === doctorId ? "var(--accent)" : "var(--line)" }} onClick={() => { setDoctorId(d.id); setSlot(""); setDate(store.rules.demoDay); }}>
                <b style={{ fontSize: 12.5 }}>{d.fullNameAr}</b>
                {d.id === doctorId ? <span className="badge gold" style={{ marginTop: 6 }}>مختارة</span> : null}
                <div className="tiny" style={{ marginTop: 4 }}>{d.titleAr}</div>
              </button>
            ))}
          </div>
        </div>
        )}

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
          <div className="between" style={{ marginTop: 12 }}>
            <span className="tiny">الأوقات المتاحة — {toArabicDate(date)}</span>
            <span className="tiny">الباهت محجوز</span>
          </div>
          {dayFull ? (
            <div className="card soft" style={{ marginTop: 10 }}>
              <b style={{ fontSize: 12.5 }}>{chosenDoctor?.fullNameAr} مكتملة اليوم</b>
              <div className="tiny" style={{ marginTop: 4 }}>الخدمة: {chosenService?.nameAr}. مفيش موعد فاضي في {toArabicDate(date)}.</div>
              {alternatives.length ? (
                <>
                  <div className="tiny" style={{ marginTop: 9 }}>طبيبات تقدم نفس الخدمة وعندها مكان</div>
                  <div style={{ display: "grid", gap: 6, marginTop: 6 }}>
                    {alternatives.slice(0, 3).map((alt) => (
                      <button key={alt.doctor.id} className="between card flat" style={{ textAlign: "right", padding: "8px 10px" }}
                        onClick={() => { setDoctorId(alt.doctor.id); setDate(alt.date); setSlot(alt.slotTime); }}>
                        <span>
                          <b style={{ fontSize: 12.5 }}>{alt.doctor.fullNameAr}</b>
                          <div className="tiny">أقرب يوم فيه مكان: {toArabicDate(alt.date)} · {toArabicTime(alt.slotTime)}</div>
                        </span>
                        <span className="badge sky">{toArabicDigits(alt.freeSlots)} متاح</span>
                      </button>
                    ))}
                  </div>
                </>
              ) : <div className="tiny" style={{ marginTop: 8 }}>مفيش طبيبة تانية تقدم نفس الخدمة عندها مكان قريب.</div>}
              <div className="between" style={{ marginTop: 10, paddingTop: 9, borderTop: "1px solid var(--line)" }}>
                <div>
                  <b style={{ fontSize: 12.5 }}>قائمة الانتظار عند {chosenDoctor?.fullNameAr}</b>
                  <div className="tiny">تنضمي في الترتيب، ولما موعد يتفضى بنبلغك.</div>
                </div>
                <button className="btn gold sm" onClick={() => {
                  store.addToWaitlist({ patientNameAr: name, patientPhone: phone, serviceId, doctorId, date });
                }}>أضف لقائمة الانتظار</button>
              </div>
            </div>
          ) : null}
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
            {showPrice ? (
              <div style={{ textAlign: "left" }}>
                <div className="tiny">السعر</div>
                <b style={{ fontSize: 18, color: "var(--accent-deep)" }}>{toArabicDigits(chosenService?.priceEgp ?? 0)} ج.م</b>
              </div>
            ) : null}
            <button className="btn gold" disabled={!slot} onClick={confirm}>تأكيد الحجز</button>
          </div>
        </div>
      </div>
    </>
  );
}
