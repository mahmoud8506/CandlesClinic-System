import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../store";
import { NavIcon } from "../components/Icon";
import { toArabicDate, toArabicDigits, toArabicTime, todayIso, toArabicNumber } from "../../../core/src";

export default function Home() {
  const store = useStore();
  const navigate = useNavigate();
  const departments = [...store.seed.departments].filter((d) => d.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  const offers = store.seed.offers;
  const mine = store.appointmentsFor();
  const next = mine.find((a) => a.appointmentDate >= store.rules.demoDay && a.status !== "CANCELLED");

  return (
    <>
      <div className="topbar home-top">
        <div>
          <h1>أهلاً بك في {store.rules.clinic.nameAr}</h1>
          <div className="sub">{toArabicDate(todayIso())} · فرع المنصورة والقاهرة الجديدة</div>
        </div>
        <div className="grow" />
        {store.actor?.role === "PATIENT" ? (
          <Link className="icon-btn bell-btn" to="/notifications" aria-label="تنبيهاتي" title="تنبيهاتي">
            <NavIcon name="bell" />
            {store.unreadNotices ? <span className="bell-count">{toArabicDigits(store.unreadNotices)}</span> : null}
          </Link>
        ) : null}
        {store.actor ? <span className="chip" style={{ padding: "8px 14px" }}>{store.actor.displayNameAr}</span> : null}
        {!store.actor ? <Link className="btn gold" to="/login">دخول</Link> : null}
        <Link className="btn" to="/appointments">مواعيدي</Link>
        {store.actor ? (
          <button className="btn" onClick={() => { store.logout(); navigate("/"); }}>خروج</button>
        ) : null}
        <Link className="btn gold" to="/book">احجزي موعدك الآن</Link>
      </div>
      <div className="content">
        <div className="hero">
          <div className="deco" />
          <div style={{ position: "relative", maxWidth: 520 }}>
            <span className="badge" style={{ background: "rgba(255,255,255,.16)", color: "#fff", borderColor: "rgba(255,255,255,.4)" }}>
              عيادة الجلدية والتجميل
            </span>
            <h2 style={{ marginTop: 10 }}>رعاية متكاملة لبشرتك<br />وجمالك وصحتك</h2>
            <p>احجزي موعدك في دقيقة واحدة، اختاري الطبيبة والوقت المناسب لك، واستلمي كارت الحجز بكود على واتساب.</p>
          </div>
        </div>

        {next ? (
          <div className="card soft between">
            <div>
              <div className="tiny">موعدك القادم</div>
              <b style={{ fontSize: 14 }}>{toArabicDate(next.appointmentDate)} · {store.serviceName(next.serviceId)}</b>
              <div className="tiny">{store.doctorName(next.doctorId)} · {toArabicTime(next.slotTime)}</div>
            </div>
            <Link className="btn" to="/appointments">كل مواعيدي</Link>
          </div>
        ) : null}

        <div>
          <div className="between" style={{ marginBottom: 10 }}>
            <b style={{ fontSize: 15 }}>أقسام العيادة</b>
            <span className="tiny">{departments.length} أقسام</span>
          </div>
          <div className="grid g3">
            {departments.map((d) => {
              const services = store.seed.services.filter((s) => s.departmentId === d.id && s.isActive);
              return (
                <div className="dept-card" key={d.id}>
                  <div className="band" aria-hidden><span className="glyph">{d.nameAr.replace(/^ال/, "").charAt(0)}</span></div>
                  <div className="body">
                    <b style={{ fontSize: 13 }}>{d.nameAr}</b>
                    <div className="tiny" style={{ marginTop: 4 }}>{d.descriptionAr}</div>
                    <div className="tiny" style={{ marginTop: 8 }}>{services.length} خدمات · من {Math.min(...services.map((s) => s.priceEgp))} ج.م</div>
                    <Link className="btn sm" style={{ marginTop: 10 }} to={`/book?dept=${d.id}`}>احجزي في هذا القسم</Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <div className="between" style={{ marginBottom: 10 }}><b style={{ fontSize: 15 }}>العروض والباقات</b></div>
          <div className="grid g3">
            {offers.map((o) => {
              const was = o.originalPriceEgp ?? o.priceEgp;
              const off = Math.round(((was - o.priceEgp) * 100) / was);
              return (
                <Link className="card" key={o.id} to={`/offers/${o.id}`}>
                  <div className="between"><b style={{ fontSize: 13 }}>{o.titleAr}</b><span className="badge gold">خصم {off}%</span></div>
                  <div className="row" style={{ marginTop: 10 }}>
                    <b style={{ fontSize: 18, color: "var(--accent-deep)" }}>{toArabicNumber(o.priceEgp)} ج.م</b>
                    <span className="tiny" style={{ textDecoration: "line-through" }}>{toArabicNumber(was)} ج.م</span>
                  </div>
                  <div className="tiny" style={{ marginTop: 6 }}>{o.sessionsCount} جلسات</div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
