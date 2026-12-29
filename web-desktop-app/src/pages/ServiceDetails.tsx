import { Link, useParams } from "react-router-dom";
import { useStore } from "../store";
import { Back } from "../components/Back";

/** تفاصيل الخدمة — the approved design: name, price/duration chips, description, instructions, doctors. */
export default function ServiceDetails() {
  const store = useStore();
  const { id = "" } = useParams();
  const service = store.seed.services.find((s) => s.id === id);
  if (!service) {
    return <div className="content"><div className="card">الخدمة غير موجودة. <Link className="lnk" to="/">الرئيسية</Link></div></div>;
  }
  const department = store.seed.departments.find((d) => d.id === service.departmentId);
  const doctors = store.seed.doctorServices
    .filter((x) => x.serviceId === service.id)
    .map((x) => store.seed.doctors.find((d) => d.id === x.doctorId))
    .filter((d): d is NonNullable<typeof d> => !!d && d.isActive);
  const prep = (service as unknown as { prepInstructionsAr?: string }).prepInstructionsAr ?? "";
  const desc = (service as unknown as { descriptionAr?: string }).descriptionAr ?? "";
  const steps = prep ? prep.split(/[.،\n]+/).map((s: string) => s.trim()).filter(Boolean) : [];
  // Both switches are the admin's, and both default to off: the patient sees the
  // service, its department and its doctors until she turns them on.
  const showPrice = store.actor?.role !== "PATIENT" || store.settings.showPriceToPatient;
  const showDuration = store.actor?.role !== "PATIENT" || store.settings.showDurationToPatient;

  return (
    <>
      <div className="topbar"><Back to="/doctors" /><div><h1>تفاصيل الخدمة</h1></div></div>
      <div className="content">
        <div className="b" style={{ fontSize: 15, textAlign: "center" }}>{service.nameAr}</div>
        <div style={{ textAlign: "center" }}>
          {showPrice ? <span className="chip on" style={{ display: "inline-block" }}>السعر: {service.priceEgp} ج.م</span> : null}{" "}
          {showDuration ? <span className="chip" style={{ display: "inline-block" }}>المدة: {service.durationMinutes} دقيقة</span> : null}
        </div>
        <div className="tiny" style={{ textAlign: "center" }}>القسم: {department?.nameAr}</div>

        {desc ? <div className="card"><div className="t">{desc}</div></div> : null}

        {steps.length ? (
          <div className="card">
            <div className="card-head"><h2>تعليمات هامة قبل الجلسة</h2></div>
            <div className="check-list">
              {steps.map((s: string) => (
                <div className="check-row" key={s}><span className="check-mark" aria-hidden>✓</span><span>{s}</span></div>
              ))}
            </div>
          </div>
        ) : null}

        <div className="card">
          <div className="card-head"><h2>الأطباء والطبيبات لهذه الخدمة</h2></div>
          <div className="row" style={{ gap: 14, flexWrap: "wrap" }}>
            {doctors.length === 0 ? <div className="empty-cell">لا يوجد طبيب مسجل لهذه الخدمة.</div> : null}
            {doctors.map((d) => (
              <Link key={d.id} className="row" style={{ gap: 6, alignItems: "center" }} to={`/doctors/${d.id}`}>
                <span className="avatar" style={{ width: 34, height: 34, fontSize: 13 }}>{(d.fullNameAr.replace("د. ", "")).charAt(0)}</span>
                <span className="tiny">{d.fullNameAr}</span>
              </Link>
            ))}
          </div>
        </div>

        <Link className="btn gold" style={{ width: "100%" }} to={`/book?dept=${service.departmentId}&service=${service.id}`}>احجزي هذه الخدمة الآن</Link>
      </div>
    </>
  );
}
