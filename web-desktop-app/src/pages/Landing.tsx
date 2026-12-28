import { useNavigate } from "react-router-dom";
import { useStore } from "../store";
import { toArabicDate, toArabicTime, todayIso } from "../../../core/src";

const img = (name: string) => `${import.meta.env.BASE_URL}img/${name}`;

// Photo slots per department and offer. Anything not listed falls back to the
// designed tinted panel, so a missing photo never looks like a broken image.
const DEPT_PHOTO: Record<string, string> = {
  "dep-derma": "laser2.jpg",
  "dep-nutrition": "food2.jpg",
};
const OFFER_PHOTO: Record<string, string> = {
  "off-laser-6": "gold1.jpg",
  "off-facial-4": "clinic1.jpg",
  "off-nutrition-3": "food2.jpg",
};

export default function Landing() {
  const store = useStore();
  const navigate = useNavigate();
  const day = store.rules.demoDay;

  const departments = [...store.seed.departments].filter((d) => d.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  const offers = store.seed.offers.filter((o) => o.isActive);
  const doctors = store.seed.doctors.filter((d) => d.isActive);

  // Nearest real availability: the earliest free slot across the doctors who
  // work that day, taken from the same slot engine the booking screen uses.
  const nearest = (() => {
    let best: { doctorId: string; slot: string } | null = null;
    for (const d of doctors) {
      const free = store.slotsFor(d.id, day).filter((s) => s.available).map((s) => s.slotTime).sort();
      if (free.length > 0 && (!best || free[0] < best.slot)) best = { doctorId: d.id, slot: free[0] };
    }
    if (!best) return null;
    const free = store.slotsFor(best.doctorId, day).filter((s) => s.available).map((s) => s.slotTime).sort();
    return { doctorId: best.doctorId, slot: best.slot, chips: free.slice(0, 4) };
  })();

  const startBooking = (opts?: { doctorId?: string; slot?: string }) => {
    store.login("PATIENT");
    const q = new URLSearchParams();
    if (opts?.doctorId) q.set("doctor", opts.doctorId);
    if (opts?.slot) q.set("slot", opts.slot);
    navigate(`/book${q.toString() ? `?${q}` : ""}`);
  };

  return (
    <div className="landing">
      <header className="lnav">
        <div className="lnav-brand">
          <div className="brand-mark">✦</div>
          <div>
            <b>{store.rules.clinic.nameAr}</b>
            <span>{store.rules.clinic.nameEn}</span>
          </div>
        </div>
        <nav className="lnav-links">
          <a className="on" href="#/">الرئيسية</a>
          <a href="#/departments">الأقسام</a>
          <a href="#/doctors">الأطباء</a>
          <a href="#/offers">العروض والباقات</a>
          <a href="#/blog">المدونة</a>
          <a href="#/contact">اتصل بنا</a>
        </nav>
        <div className="lnav-actions">
          <button className="btn gold" onClick={() => startBooking()}>احجزي موعدك الآن</button>
          <button className="btn" onClick={() => navigate("/staff")}>دخول الموظفين</button>
        </div>
      </header>

      <section className="hero-l">
        <img className="hero-img" src={img("facial2.jpg")} alt="" />
        <div className="hero-veil" />
        <div className="hero-inner">
          <div className="hero-copy">
            <span className="hero-badge">عيادة الجلدية والتجميل · المنصورة والقاهرة الجديدة</span>
            <h1>رعاية متكاملة لبشرتك<br />وجمالك وصحتك</h1>
            <p>
              احجزي موعدك في دقيقة واحدة، اختاري الطبيبة والوقت المناسب لك، واستلمي كارت الحجز بكود QR
              على واتساب.
            </p>
            <div className="row" style={{ gap: 10, marginTop: 16 }}>
              <button className="btn gold lg" onClick={() => startBooking()}>احجزي موعدك الآن</button>
              <a className="btn lg ghost-light" href="#/contact">اتصلي بنا</a>
            </div>
          </div>

          {nearest ? (
            <div className="nearest">
              <div className="between">
                <span className="tiny gold-text">أقرب موعد متاح</span>
                <span className="badge green">متاح الآن</span>
              </div>
              <div className="nearest-when">{toArabicDate(day)} · {toArabicTime(nearest.slot)}</div>
              <div className="tiny">{store.doctorName(nearest.doctorId)} — {store.seed.departments.find((d) => d.id === store.seed.doctors.find((x) => x.id === nearest.doctorId)?.departmentId)?.nameAr}</div>
              <div className="row wrap" style={{ gap: 6, marginTop: 10 }}>
                {nearest.chips.map((t) => (
                  <button key={t} className={`chip${t === nearest.slot ? " on" : ""}`} onClick={() => startBooking({ doctorId: nearest.doctorId, slot: t })}>
                    {toArabicTime(t)}
                  </button>
                ))}
              </div>
              <button className="btn gold" style={{ marginTop: 12, width: "100%" }} onClick={() => startBooking({ doctorId: nearest.doctorId, slot: nearest.slot })}>
                تأكيد هذا الموعد
              </button>
            </div>
          ) : null}
        </div>
      </section>

      <section className="lsec">
        <div className="between" style={{ marginBottom: 12 }}>
          <b style={{ fontSize: 17 }}>أقسام العيادة</b>
          <a className="lnk" href="#/departments">عرض كل الأقسام ‹</a>
        </div>
        <div className="grid g3">
          {departments.map((d) => {
            const services = store.seed.services.filter((s) => s.departmentId === d.id && s.isActive);
            const photo = DEPT_PHOTO[d.id];
            return (
              <article className="lcard" key={d.id}>
                <div className={`lcard-photo${photo ? "" : " tinted"}`}>
                  {photo ? <img src={img(photo)} alt="" /> : <span className="glyph">{d.nameAr.replace(/^ال/, "").charAt(0)}</span>}
                  <button className="bookmark" aria-label="حفظ">☆</button>
                </div>
                <div className="lcard-body">
                  <b>{d.nameAr}</b>
                  <p>{d.descriptionAr}</p>
                  <div className="between">
                    <button className="btn sm gold-outline" onClick={() => startBooking()}>احجزي في هذا القسم</button>
                    <span className="tiny">{services.length} خدمات · من {Math.min(...services.map((s) => s.priceEgp))} ج.م</span>
                  </div>
                </div>
              </article>
            );
          })}
          <article className="lcard" key="offers-teaser">
            <div className="lcard-photo">
              <img src={img("gold1.jpg")} alt="" />
              <button className="bookmark" aria-label="حفظ">☆</button>
            </div>
            <div className="lcard-body">
              <b>العروض والباقات</b>
              <p>باقات ليزر وتنظيف بشرة بأسعار مجمّعة، مع متابعة بين الجلسات.</p>
              <div className="between">
                <a className="btn sm gold-outline" href="#/offers">شوفي الباقات</a>
                <span className="tiny">{offers.length} باقات</span>
              </div>
            </div>
          </article>
        </div>
      </section>

      <section className="lsec">
        <div className="between" style={{ marginBottom: 12 }}>
          <b style={{ fontSize: 17 }}>العروض والباقات</b>
          <a className="lnk" href="#/offers">عرض كل العروض ‹</a>
        </div>
        <div className="grid g3">
          {offers.map((o) => {
            const was = o.originalPriceEgp ?? o.priceEgp;
            const off = Math.round(((was - o.priceEgp) * 100) / was);
            const photo = OFFER_PHOTO[o.id];
            return (
              <article className="lcard offer" key={o.id}>
                <div className={`lcard-photo sq${photo ? "" : " tinted"}`}>
                  {photo ? <img src={img(photo)} alt="" /> : <span className="glyph">{o.titleAr.charAt(0)}</span>}
                </div>
                <div className="lcard-body">
                  <div className="between"><b>{o.titleAr}</b><span className="badge gold">خصم {off}%</span></div>
                  <div className="row" style={{ gap: 8, marginTop: 6 }}>
                    <b className="price">{o.priceEgp.toLocaleString("en-US")} ج.م</b>
                    <span className="tiny strike">{was.toLocaleString("en-US")} ج.م</span>
                  </div>
                  <button className="btn sm gold-outline" style={{ marginTop: 10, width: "100%" }} onClick={() => startBooking()}>احجزي الباقة</button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <footer className="lfoot">
        <div className="between" style={{ alignItems: "flex-start", gap: 24, flexWrap: "wrap" }}>
          <div>
            <div className="lnav-brand" style={{ marginBottom: 8 }}>
              <div className="brand-mark">✦</div>
              <div><b>{store.rules.clinic.nameAr}</b><span>{store.rules.clinic.nameEn}</span></div>
            </div>
            <div className="tiny">{store.seed.branches[0]?.addressAr}</div>
            <div className="tiny">{store.seed.branches[0]?.workingHoursAr}</div>
          </div>
          <div>
            <div className="tiny">الهاتف</div>
            <b className="mono" dir="ltr">{store.seed.branches[0]?.phone}</b>
            <div className="row" style={{ gap: 8, marginTop: 10 }}>
              <a className="chip" href="#/contact">واتساب</a>
              <a className="chip" href={store.seed.branches[0]?.mapsUrl ?? "#/contact"} target="_blank" rel="noreferrer">خريطة الفرع</a>
            </div>
          </div>
          <div style={{ textAlign: "left" }}>
            <div className="tiny">© 2026 {store.rules.clinic.nameAr} — جميع الحقوق محفوظة</div>
            <div className="tiny" style={{ marginTop: 6 }}>{toArabicDate(todayIso())}</div>
          </div>
        </div>
      </footer>
    </div>
  );
}
