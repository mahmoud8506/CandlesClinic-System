import { Link, useParams } from "react-router-dom";
import { useStore } from "../store";
import { servicePrice, toArabicNumber } from "../../../core/src";
import { Back } from "../components/Back";

/** صفحة القسم: خدماته وأطباؤه، ومنها للحجز مباشرة. */
export default function Department() {
  const store = useStore();
  const { id } = useParams();
  const dep = store.seed.departments.find((d) => d.id === id);
  if (!dep) return <div className="card"><div className="tiny">القسم مش موجود.</div></div>;

  const services = store.seed.services.filter((s) => s.departmentId === dep.id);
  const doctors = store.seed.doctors.filter((d) => d.departmentId === dep.id);
  const showPrice = store.settings.showPriceToPatient !== false;
  const showDuration = store.settings.showDurationToPatient !== false;

  return (
    <>
      <div className="topbar home-top">
        <div>
          <h1>{dep.nameAr}</h1>
          <div className="sub">الخدمات والأطباء</div>
        </div>
        <div className="grow" />
        <Back to="/" />
      </div>
      <div className="content">

      <div className="sec-title">الخدمات المتاحة</div>
      <div className="card" style={{ padding: "4px 14px" }}>
        {services.length === 0 ? <div className="tiny" style={{ padding: 10 }}>مفيش خدمات مسجّلة في القسم.</div> : services.map((s) => (
          <div key={s.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10,
              padding: "10px 2px", borderBottom: "1px solid var(--line)" }}>
            <div style={{ minWidth: 0 }}>
              <b style={{ fontSize: 12.5 }}>{s.nameAr}</b>
              {showDuration ? <div className="pill">مدة الجلسة: {toArabicNumber(s.durationMinutes)} دقيقة</div> : null}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flex: "0 0 auto", whiteSpace: "nowrap" }}>
              {showPrice ? <span className="price">{toArabicNumber(servicePrice(store.seed, s.id))} ج.م</span> : null}
              <Link className="det" to={`/service/${s.id}`}>تفاصيل</Link>
            </div>
          </div>
        ))}
      </div>

      <div className="sec-title">أطباء القسم</div>
      {doctors.map((d) => (
        <div key={d.id} style={{ background: "#fff", border: "1px solid var(--line)", borderRadius: 18, padding: 14, boxShadow: "var(--shadow)" }}>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <div className="ava" style={{ width: 42, height: 42 }}>
              <img src={`${import.meta.env.BASE_URL}logo.png`} alt="" style={{ objectFit: "contain", background: "#FBF1DC" }} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <b style={{ fontSize: 12.5 }}>{d.fullNameAr}</b>
              <div className="pill">{(d as { titleAr?: string }).titleAr ?? ""}</div>
            </div>
          </div>
          <Link className="btn ghost" style={{ marginTop: 10 }} to={`/book?doctor=${d.id}`}>احجزي مع {d.fullNameAr}</Link>
        </div>
      ))}

      <Link className="btn gold" style={{ width: "100%", marginTop: 10 }} to={`/book?department=${dep.id}`}>احجزي موعدك الآن</Link>
      </div>
    </>
  );
}
