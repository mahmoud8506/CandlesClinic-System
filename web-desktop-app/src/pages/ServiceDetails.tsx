import { Link, useParams } from "react-router-dom";
import { useStore } from "../store";

/** تفاصيل الخدمة — the approved sheet: price/duration chips, description, instructions, doctors. */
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

  return (
    <>
      <div className="topbar"><div><Link className="lnk tiny" to="/">‹ الرئيسية</Link><h1>{service.nameAr}</h1></div></div>
      <div className="content">
        <div className="card">
          <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
            <span className="chip">السعر: <b>{service.priceEgp} ج.م</b></span>
            <span className="chip">المدة: <b>{service.durationMinutes} دقيقة</b></span>
          </div>
          <div className="tiny" style={{ marginTop: 10 }}>القسم: {department?.nameAr}</div>
          {desc ? <p style={{ marginTop: 10, fontSize: 12.5, lineHeight: 1.9 }}>{desc}</p> : null}
        </div>

        {steps.length ? (
          <div className="card">
            <div className="card-head"><h2>تعليمات هامة قبل الجلسة</h2></div>
            <ul style={{ margin: 0, paddingInlineStart: 18, fontSize: 12.5, lineHeight: 2 }}>
              {steps.map((s: string) => <li key={s}>{s}</li>)}
            </ul>
          </div>
        ) : null}

        <div className="card">
          <div className="card-head"><h2>الأطباء المتاحون لهذه الخدمة</h2></div>
          <div className="row" style={{ gap: 12, flexWrap: "wrap" }}>
            {doctors.length === 0 ? <div className="empty-cell">لا يوجد طبيب مسجل لهذه الخدمة.</div> : null}
            {doctors.map((d) => (
              <Link key={d.id} className="row" style={{ gap: 8, alignItems: "center" }} to={`/doctors/${d.id}`}>
                <span className="avatar" style={{ width: 40, height: 40, fontSize: 15 }}>{(d.fullNameAr.replace("د. ", "")).charAt(0)}</span>
                <span className="tiny">{d.fullNameAr}</span>
              </Link>
            ))}
          </div>
        </div>

        <Link className="btn gold" style={{ width: "100%" }} to={`/book?dept=${service.departmentId}`}>احجزي هذه الخدمة الآن</Link>
      </div>
    </>
  );
}
