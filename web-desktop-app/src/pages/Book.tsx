import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useStore } from "../store";
import { NavIcon } from "../components/Icon";
import { toArabicDate, toArabicTime, toArabicDigits, toArabicNumber, WEEKDAYS_AR } from "../../../core/src";
import { nextWorkingDays, workingDaySet } from "../lib/schedule";

const GOLD = "#C9A227";
const GOLD_DEEP = "#A8853F";
const CREAM = "#FBF7EF";
const INK = "#3A2E1C";
const MUTED = "#8A8275";

/** أيقونة الخدمة من اسمها: ليزر/بشرة → لمعة، استشارة → سماعة، تغذية → ورقة. */
function serviceIcon(nameAr: string): string {
  if (nameAr.includes("تغذية")) return "leaf";
  if (nameAr.includes("استشارة") || nameAr.includes("كشف")) return "stethoscope";
  if (nameAr.includes("ليزر") || nameAr.includes("بشرة") || nameAr.includes("تفتيح")) return "sparkle";
  if (nameAr.includes("شعر") || nameAr.includes("إزالة")) return "scissors";
  return "star";
}

/**
 * حجز موعد جديد — تصميم المرجع: خطوة ١ من ٣، تبديل «الخدمة أولًا / الطبيب أولًا»،
 * شريط خدمات أفقي بكروت، ثم طبيبات الخدمة، ثم التاريخ والوقت، وشريط سفلي ثابت بالمبلغ.
 */
export default function Book() {
  const store = useStore();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const services = store.seed.services.filter((s) => s.isActive);
  const doctorsAll = store.seed.doctors.filter((d) => d.isActive);

  const serviceParam = params.get("service");
  const doctorParam = params.get("doctor");
  const [mode, setMode] = useState<"service" | "doctor">(doctorParam ? "doctor" : "service");
  const [serviceId, setServiceId] = useState(serviceParam ?? services[0]?.id ?? "");
  const [doctorId, setDoctorId] = useState(doctorParam ?? "");
  const [step, setStep] = useState<1 | 2>(1);
  const [slot, setSlot] = useState(params.get("slot") ?? "");
  const [name, setName] = useState("مريم أحمد");
  const [phone, setPhone] = useState("01000000001");
  const [password, setPassword] = useState("");

  const chosenService = services.find((s) => s.id === serviceId);
  const offering = store.seed.doctorServices.filter((x) => x.serviceId === serviceId).map((x) => x.doctorId);
  const doctorsForService = offering.length ? doctorsAll.filter((d) => offering.includes(d.id)) : doctorsAll;
  const doctorServices = store.seed.doctorServices.filter((x) => x.doctorId === doctorId).map((x) => x.serviceId);
  const servicesForDoctor = doctorServices.length ? services.filter((s) => doctorServices.includes(s.id)) : services;

  const chosenDoctor = doctorsAll.find((d) => d.id === doctorId) ?? null;
  const workingDays = workingDaySet(store.doctorSchedule(doctorId)?.workingDays as unknown as string);
  const days = useMemo(
    () => nextWorkingDays(workingDays, store.rules.demoDay, 8),
    [store.rules.demoDay, doctorId, store.seed.doctorSchedules],
  );
  const [date, setDate] = useState(days[0] ?? store.rules.demoDay);

  const isPatient = store.actor?.role === "PATIENT";
  const showPrice = !isPatient || store.settings.showPriceToPatient;
  const showDuration = !isPatient || store.settings.showDurationToPatient;
  const slots = doctorId ? store.slotsFor(doctorId, date) : [];
  const dayFull = slots.length > 0 && slots.every((s) => !s.available);
  const alternatives = dayFull ? store.alternativesFor(serviceId, doctorId, date) : [];
  const total = showPrice ? (chosenService?.priceEgp ?? 0) : 0;

  /* رابط بيحمل خدمة أو طبيبة (من صفحة الخدمة أو ملف الطبيبة) بيغلب أي اختيار قديم. */
  useEffect(() => {
    if (serviceParam && services.some((s) => s.id === serviceParam)) {
      setServiceId(serviceParam);
      setMode("service");
      setSlot("");
    }
    if (doctorParam && doctorsAll.some((d) => d.id === doctorParam)) {
      setDoctorId(doctorParam);
      setMode("doctor");
      setSlot("");
    }
  }, [params.toString()]);

  useEffect(() => {
    if (!doctorId && doctorsForService.length) setDoctorId(doctorsForService[0].id);
  }, [doctorId, doctorsForService.length]);

  useEffect(() => {
    if (days.length && !days.includes(date)) { setDate(days[0]); setSlot(""); }
  }, [days, date]);

  function pickService(id: string) {
    setServiceId(id);
    const firstDoctor = store.seed.doctors.find((d) => d.isActive && store.seed.doctorServices.some((x) => x.serviceId === id && x.doctorId === d.id));
    if (firstDoctor) setDoctorId(firstDoctor.id);
    setSlot("");
    setDate(store.rules.demoDay);
  }

  function pickDoctor(id: string) {
    setDoctorId(id);
    const svc = store.seed.doctorServices.filter((x) => x.doctorId === id)
      .map((x) => store.seed.services.find((s) => s.id === x.serviceId && s.isActive)).find(Boolean);
    if (svc) setServiceId(svc.id);
    setSlot("");
    setDate(store.rules.demoDay);
  }

  function confirm() {
    if (!slot || !serviceId || !doctorId) return;
    const appointment = store.book({ serviceId, doctorId, date, slotTime: slot, patientNameAr: name, patientPhone: phone, password });
    if (appointment) navigate(`/ticket/${appointment.bookingCode}`);
  }

  return (
    <div style={{ background: CREAM, minHeight: "100%", paddingBottom: 96 }}>
      <div className="topbar" style={{ background: CREAM, borderBottom: "1px solid #EFE6D4" }}>
        <div>
          <h1 style={{ color: INK }}>حجز موعد جديد</h1>
          <div className="sub" style={{ color: MUTED }}>خطوة {toArabicDigits(step)} من ٣</div>
        </div>
        <div className="grow" />
        <button className="icon-btn" aria-label="رجوع" onClick={() => navigate(-1)}>→</button>
      </div>

      <div className="content" style={{ background: CREAM }}>
        {step === 1 ? (
          <>
            <div className="card" style={{ background: "#fff", border: "1px solid #EFE6D4" }}>
              <div className="row" style={{ gap: 8 }}>
                <button className="chip" onClick={() => setMode("service")}
                  style={{ flex: 1, justifyContent: "center", background: mode === "service" ? GOLD : "#fff", color: mode === "service" ? "#fff" : INK, borderColor: mode === "service" ? GOLD : "#EFE6D4", fontWeight: 800 }}>
                  اختر الخدمة أولًا
                </button>
                <button className="chip" onClick={() => setMode("doctor")}
                  style={{ flex: 1, justifyContent: "center", background: mode === "doctor" ? GOLD : "#fff", color: mode === "doctor" ? "#fff" : INK, borderColor: mode === "doctor" ? GOLD : "#EFE6D4", fontWeight: 800 }}>
                  اختر الطبيب أولًا
                </button>
              </div>

              <div style={{ marginTop: 14, fontSize: 13, fontWeight: 800, color: INK }}>
                {mode === "service" ? "اختر الخدمة" : "اختر الطبيب"}
              </div>
              <div className="hstrip" style={{ marginTop: 8 }}>
                {(mode === "service" ? services : doctorsAll).map((item) => {
                  const isService = mode === "service";
                  const s = isService ? (item as typeof services[number]) : null;
                  const d = !isService ? (item as typeof doctorsAll[number]) : null;
                  const selected = isService ? s!.id === serviceId : d!.id === doctorId;
                  return (
                    <button key={item.id} onClick={() => (isService ? pickService(s!.id) : pickDoctor(d!.id))}
                      style={{
                        flex: "0 0 auto", width: 132, textAlign: "right", padding: 10, borderRadius: 14,
                        background: "#fff", border: `1.5px solid ${selected ? GOLD : "#EFE6D4"}`,
                        boxShadow: selected ? "0 4px 12px rgba(201,162,39,.18)" : "none", position: "relative",
                      }}>
                      {selected ? (
                        <span style={{ position: "absolute", top: 6, insetInlineStart: 6, width: 18, height: 18, borderRadius: 99, background: GOLD, color: "#fff", fontSize: 11, display: "grid", placeItems: "center" }}>✓</span>
                      ) : null}
                      <div style={{ width: 34, height: 34, borderRadius: 99, background: "#FBF1DC", display: "grid", placeItems: "center", color: GOLD_DEEP, marginBottom: 6 }}>
                        <NavIcon name={isService ? serviceIcon(s!.nameAr) : "stethoscope"} />
                      </div>
                      <div style={{ fontSize: 12, fontWeight: 800, color: INK, lineHeight: 1.35 }}>{isService ? s!.nameAr : d!.fullNameAr}</div>
                      <div style={{ fontSize: 10.5, color: MUTED, marginTop: 3 }}>
                        {isService ? (store.seed.departments.find((x) => x.id === s!.departmentId)?.nameAr ?? "") : d?.titleAr ?? ""}
                      </div>
                      {isService ? (
                        <div style={{ fontSize: 11, color: GOLD_DEEP, fontWeight: 800, marginTop: 5 }}>
                          {showPrice ? `${toArabicNumber(s!.priceEgp)} ج.م` : ""}
                          {showDuration ? <span style={{ color: MUTED, fontWeight: 600 }}>{showPrice ? " · " : ""}{toArabicDigits(s!.durationMinutes)} دقيقة</span> : null}
                        </div>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              {mode === "service" ? (
                <>
                  <div style={{ marginTop: 14, fontSize: 13, fontWeight: 800, color: INK }}>اختر الطبيب</div>
                  <div className="hstrip" style={{ marginTop: 8 }}>
                    {doctorsForService.map((d) => {
                      const selected = d.id === doctorId;
                      return (
                        <button key={d.id} onClick={() => setDoctorId(d.id)}
                          style={{ flex: "0 0 auto", width: 132, textAlign: "right", padding: 10, borderRadius: 14, background: "#fff", border: `1.5px solid ${selected ? GOLD : "#EFE6D4"}` }}>
                          <div style={{ width: 34, height: 34, borderRadius: 99, background: "#FBF1DC", display: "grid", placeItems: "center", color: GOLD_DEEP, marginBottom: 6 }}>
                            <NavIcon name="user" />
                          </div>
                          <div style={{ fontSize: 12, fontWeight: 800, color: INK }}>{d.fullNameAr}</div>
                          <div style={{ fontSize: 10.5, color: MUTED, marginTop: 3 }}>{d.titleAr}</div>
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <>
                  <div style={{ marginTop: 14, fontSize: 13, fontWeight: 800, color: INK }}>خدمات {chosenDoctor?.fullNameAr ?? "الطبيبة"}</div>
                  <div className="hstrip" style={{ marginTop: 8 }}>
                    {servicesForDoctor.map((s) => {
                      const selected = s.id === serviceId;
                      return (
                        <button key={s.id} onClick={() => { setServiceId(s.id); setSlot(""); }}
                          style={{ flex: "0 0 auto", width: 132, textAlign: "right", padding: 10, borderRadius: 14, background: "#fff", border: `1.5px solid ${selected ? GOLD : "#EFE6D4"}` }}>
                          <div style={{ width: 34, height: 34, borderRadius: 99, background: "#FBF1DC", display: "grid", placeItems: "center", color: GOLD_DEEP, marginBottom: 6 }}>
                            <NavIcon name={serviceIcon(s.nameAr)} />
                          </div>
                          <div style={{ fontSize: 12, fontWeight: 800, color: INK, lineHeight: 1.35 }}>{s.nameAr}</div>
                          <div style={{ fontSize: 11, color: GOLD_DEEP, fontWeight: 800, marginTop: 5 }}>
                            {showPrice ? `${toArabicNumber(s.priceEgp)} ج.م` : ""}
                            {showDuration ? <span style={{ color: MUTED, fontWeight: 600 }}>{showPrice ? " · " : ""}{toArabicDigits(s.durationMinutes)} دقيقة</span> : null}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            <div className="card" style={{ background: "#fff", border: "1px solid #EFE6D4" }}>
              <div style={{ fontSize: 13, fontWeight: 800, color: INK }}>اختر التاريخ والوقت</div>
              <div className="hstrip" style={{ marginTop: 10 }}>
                {days.map((d) => {
                  const [, , day] = d.split("-");
                  const weekday = WEEKDAYS_AR[new Date(d + "T00:00:00Z").getUTCDay()];
                  const on = d === date;
                  return (
                    <button key={d} onClick={() => { setDate(d); setSlot(""); }}
                      style={{ flex: "0 0 auto", minWidth: 74, padding: "8px 10px", borderRadius: 12, background: on ? GOLD : "#fff", border: `1.5px solid ${on ? GOLD : "#EFE6D4"}`, color: on ? "#fff" : INK }}>
                      <div style={{ fontSize: 10 }}>{weekday}</div>
                      <div style={{ fontSize: 14, fontWeight: 800 }}>{toArabicDigits(Number(day))}</div>
                    </button>
                  );
                })}
              </div>

              {dayFull ? (
                <div className="card soft" style={{ marginTop: 12, background: "#FDF6E7" }}>
                  <b style={{ fontSize: 12.5 }}>{chosenDoctor?.fullNameAr} مكتملة اليوم</b>
                  <div className="tiny" style={{ marginTop: 4 }}>مفيش موعد فاضي في {toArabicDate(date)}.</div>
                  {alternatives.length ? (
                    <div style={{ display: "grid", gap: 6, marginTop: 8 }}>
                      {alternatives.slice(0, 3).map((alt) => (
                        <button key={alt.doctor.id} className="between card flat" style={{ textAlign: "right", padding: "8px 10px", background: "#fff" }}
                          onClick={() => { setDoctorId(alt.doctor.id); setDate(alt.date); setSlot(alt.slotTime); }}>
                          <span>
                            <b style={{ fontSize: 12.5 }}>{alt.doctor.fullNameAr}</b>
                            <div className="tiny">أقرب يوم فيه مكان: {toArabicDate(alt.date)} · {toArabicTime(alt.slotTime)}</div>
                          </span>
                          <span className="badge gold">{toArabicDigits(alt.freeSlots)} متاح</span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                  <button className="btn sm gold" style={{ marginTop: 8 }} onClick={() => {
                    store.addToWaitlist({ patientNameAr: name, patientPhone: phone, serviceId, doctorId, date });
                  }}>أضف لقائمة الانتظار</button>
                </div>
              ) : (
                <>
                  <div className="between" style={{ marginTop: 12 }}>
                    <span className="tiny" style={{ color: MUTED }}>الأوقات المتاحة — {toArabicDate(date)}</span>
                    <span className="tiny" style={{ color: MUTED }}>الباهت محجوز</span>
                  </div>
                  <div className="row wrap" style={{ marginTop: 8 }}>
                    {slots.length === 0 ? <span className="tiny">لا توجد مواعيد في هذا اليوم — الطبيبة لا تعمل فيه.</span> : null}
                    {slots.map((s) => {
                      const on = s.slotTime === slot;
                      return (
                        <button key={s.slotTime} disabled={!s.available} onClick={() => setSlot(s.slotTime)}
                          className={`chip${on ? " on" : ""}`}
                          style={{ background: on ? GOLD : "#fff", borderColor: on ? GOLD : "#EFE6D4", color: on ? "#fff" : s.available ? INK : MUTED, opacity: s.available ? 1 : .45, fontWeight: 700 }}>
                          {toArabicTime(s.slotTime)}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            {step === 1 && slot ? (
              <div className="card" style={{ background: "#fff", border: "1px solid #EFE6D4" }}>
                <div style={{ fontSize: 13, fontWeight: 800, color: INK }}>بيانات العميلة</div>
                <div className="grid g2" style={{ marginTop: 10 }}>
                  <div><div className="label">الاسم بالكامل</div><div className="field"><input value={name} onChange={(e) => setName(e.target.value)} /></div></div>
                  <div><div className="label">رقم الموبايل</div><div className="field"><input value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" /></div></div>
                </div>
                {isPatient ? null : (
                  <div style={{ marginTop: 10 }}>
                    <div className="label">كلمة مرور حسابها (اختياري)</div>
                    <div className="field"><input value={password} onChange={(e) => setPassword(e.target.value)} type="password" dir="ltr" placeholder="تختارها وتستعملها بعدين" /></div>
                  </div>
                )}
              </div>
            ) : null}
          </>
        ) : null}
      </div>

      <div style={{ position: "fixed", insetInline: 0, bottom: 0, background: "#fff", borderTop: "1px solid #EFE6D4", padding: "10px 14px 14px", zIndex: 40 }}>
        <div className="between" style={{ marginBottom: 8 }}>
          <span className="tiny" style={{ color: MUTED }}>المبلغ</span>
          <b style={{ fontSize: 16, color: GOLD_DEEP }}>{showPrice ? `${toArabicNumber(total)} ج.م` : "يُحدَّد في العيادة"}</b>
        </div>
        <button className="btn gold" style={{ width: "100%", padding: "13px", fontWeight: 800, background: GOLD, borderColor: GOLD }}
          disabled={!slot || !doctorId || !serviceId || !name.trim() || !phone.trim()}
          onClick={confirm}>
          متابعة لتأكيد الحجز
        </button>
      </div>
    </div>
  );
}
