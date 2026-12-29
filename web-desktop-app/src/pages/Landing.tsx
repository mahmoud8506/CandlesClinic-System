import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../store";
import { toArabicDate, toArabicTime, toArabicNumber } from "../../../core/src";

const img = (name: string) => `${import.meta.env.BASE_URL}img/${name}`;
// The clinic logo sits at the root of public/, so it needs its own path.
const logoSrc = `${import.meta.env.BASE_URL}logo.png`;

// Photo slots, taken from the approved mock-up set. A department without a photo
// falls back to the tinted panel so the layout never shows a broken image.
const DEPT_PHOTO: Record<string, string> = {
  "dep-derma": "dept-dermatology-laser.jpg",
  "dep-nutrition": "dept-nutrition-plate.jpg",
};
const OFFER_PHOTO: Record<string, string> = {
  "off-laser-6": "offer-laser-package.jpg",
  "off-facial-4": "offer-facial-package.jpg",
  "off-nutrition-3": "offer-nutrition-package.jpg",
};

export default function Landing() {
  const store = useStore();
  const navigate = useNavigate();
  const day = store.rules.demoDay;
  const branch = store.seed.branches[0];

  const departments = [...store.seed.departments].filter((d) => d.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  const offers = store.seed.offers.filter((o) => o.isActive);

  // The card shows the earliest free slot across every doctor working that day,
  // from the same engine the booking screen uses.
  const nearest = (() => {
    let best: { doctorId: string; slot: string } | null = null;
    for (const d of store.seed.doctors.filter((x) => x.isActive)) {
      const free = store.slotsFor(d.id, day).filter((s) => s.available).map((s) => s.slotTime).sort();
      if (free.length && (!best || free[0] < best.slot)) best = { doctorId: d.id, slot: free[0] };
    }
    if (!best) return null;
    const free = store.slotsFor(best.doctorId, day).filter((s) => s.available).map((s) => s.slotTime).sort();
    return { ...best, chips: free.slice(0, 4) };
  })();

  const startBooking = (opts?: { doctorId?: string; slot?: string }) => {
    const q = new URLSearchParams();
    if (opts?.doctorId) q.set("doctor", opts.doctorId);
    if (opts?.slot) q.set("slot", opts.slot);
    navigate(`/book${q.toString() ? `?${q}` : ""}`);
  };

  const deptOf = (doctorId: string) =>
    store.seed.departments.find((d) => d.id === store.seed.doctors.find((x) => x.id === doctorId)?.departmentId)?.nameAr ?? "";

  return (
    <div className="landing">
      <div className="webnav">
        <div className="wnav-brand">
          <div className="candle"><img src={logoSrc} alt="" /></div>
          <div>
            <b>Candles Clinics</b>
          </div>
        </div>
        <div className="links">
          <a className="on" href="#top">الرئيسية</a>
          <a href="#departments">الأقسام</a>
          <a href="#nearest">الأطباء</a>
          <a href="#offers">العروض والباقات</a>
          <a href="#offers">المدونة</a>
          <a href="#contact">اتصل بنا</a>
        </div>
        <div className="row" style={{ gap: 9 }}>
          {store.actor && store.actor.role === "PATIENT" ? (
            <>
              <Link className="chip" style={{ padding: "8px 14px" }} to="/appointments">مواعيدي</Link>
              <span className="chip" style={{ padding: "8px 14px" }}>{store.actor.displayNameAr}</span>
              <button className="chip" style={{ padding: "8px 14px" }} onClick={() => { store.logout(); navigate("/"); }}>خروج</button>
            </>
          ) : (
            /* دخول المريضات من هنا؛ دخول الموظفين على عنوانه المستقل #/staff */
            <Link className="chip" style={{ padding: "8px 14px" }} to="/login">دخول</Link>
          )}
          <button className="btn gold" style={{ padding: "10px 18px", fontSize: 12 }} onClick={() => startBooking()}>احجزي موعدك الآن</button>
        </div>
      </div>

      <div className="websec sec-hero" id="top">
        <div className="hero-l" id="nearest">
          {/* غلاف الصفحة اللي المدير بيرفعه من «صور صفحة البداية»، والصورة الأصلية لو مفيش. */}
          <img className="hero-img" src={store.seed.homeCover || img("hero-treatment.jpg")} alt="" />
          <div className="hero-veil" />
          <div className="hero-inner">
            <div className="hero-copy">
              <span className="hero-badge">عيادة الجلدية والتجميل · المنصورة والقاهرة الجديدة</span>
              <h1>رعاية متكاملة لبشرتك<br />وجمالك وصحتك</h1>
              <p>احجزي موعدك في دقيقة واحدة، اختاري الطبيبة والوقت المناسب لك، واستلمي كارت الحجز بكود QR على واتساب.</p>
              <div className="row" style={{ gap: 10, marginTop: 14 }}>
                <button className="btn gold" style={{ padding: "12px 24px", fontSize: 12.5 }} onClick={() => startBooking()}>احجزي موعدك الآن</button>
                <a className="btn hero-ghost" href="#contact">اتصلي بنا</a>
              </div>
            </div>

            {nearest ? (
              <div className="nearest">
                <div className="between">
                  <span className="tiny gold-text">أقرب موعد متاح</span>
                  <span className="badge green" style={{ fontSize: 11 }}>متاح الآن</span>
                </div>
                <div className="nearest-when">{toArabicDate(day)} · {toArabicTime(nearest.slot)}</div>
                <div className="tiny" style={{ marginTop: 2 }}>{store.doctorName(nearest.doctorId)} — {deptOf(nearest.doctorId)}</div>
                <div className="row" style={{ gap: 6, marginTop: 9 }}>
                  {nearest.chips.map((t) => (
                    <button key={t} className={`chip${t === nearest.slot ? " on" : ""}`} style={{ padding: "5px 10px", fontSize: 11 }} onClick={() => startBooking({ doctorId: nearest.doctorId, slot: t })}>
                      {toArabicTime(t)}
                    </button>
                  ))}
                </div>
                <button className="btn gold" style={{ marginTop: 10, padding: 9, fontSize: 11.5, width: "100%" }} onClick={() => startBooking({ doctorId: nearest.doctorId, slot: nearest.slot })}>
                  تأكيد هذا الموعد
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="websec sec-depts" id="departments">
        <div className="sec-head">
          <b>أقسام العيادة</b>
          <a className="sec-link" href="#departments">عرض كل الأقسام ‹</a>
        </div>
        <div className="dgrid">
          {departments.map((d) => {
            const services = store.seed.services.filter((s) => s.departmentId === d.id && s.isActive);
            /* صورة القسم اللي المدير رفعها الأول (بترفع كـ data URL)، ولو مفيش يرجع لصورة الحزمة. */
            const uploaded = (d.imageFile ?? "").startsWith("data:") ? d.imageFile : "";
            const photo = uploaded || DEPT_PHOTO[d.id];
            return (
              <div className="dcard flat" key={d.id}>
                <div className={`dept-photo${photo ? "" : " tinted"}`}>
                  {photo ? <img src={photo.startsWith("data:") ? photo : img(photo)} alt="" /> : <span className="glyph">{d.nameAr.replace(/^ال/, "").charAt(0)}</span>}
                  <div className="dept-tile">✦</div>
                </div>
                <div className="dept-body">
                  <b style={{ fontSize: 12.5 }}>{d.nameAr}</b>
                  <div className="tiny" style={{ marginTop: 3, lineHeight: 1.55 }}>{d.descriptionAr}</div>
                  <Link className="dept-cta" to={`/department/${d.id}`}>تفاصيل القسم ‹</Link>
                  <button className="dept-cta" onClick={() => startBooking()}>احجزي في هذا القسم ‹</button>
                </div>
              </div>
            );
          })}
          <div className="dcard flat">
            <div className="dept-photo">
              <img src={img("offer-laser-package.jpg")} alt="" />
              <div className="dept-tile">✦</div>
            </div>
            <div className="dept-body">
              <b>العروض والباقات</b>
              <div className="tiny" style={{ marginTop: 3, lineHeight: 1.6 }}>باقات ليزر وتنظيف بشرة بأسعار مخفضة</div>
              <a className="dept-cta" href="#offers">شوفي الباقات ‹</a>
            </div>
          </div>
        </div>
      </div>

      <div className="websec sec-offers" id="offers">
        <div className="sec-head">
          <b>العروض والباقات</b>
          <a className="sec-link" href="#offers">عرض كل العروض ‹</a>
        </div>
        <div className="dgrid">
          {offers.map((o) => {
            const was = o.originalPriceEgp ?? o.priceEgp;
            const off = Math.round(((was - o.priceEgp) * 100) / was);
            const photo = OFFER_PHOTO[o.id];
            return (
              <div className="dcard" key={o.id} style={{ padding: 10, display: "flex", gap: 11, alignItems: "center" }}>
                <div className={`offer-photo${photo ? "" : " tinted"}`}>
                  {photo ? <img src={img(photo)} alt="" /> : <span className="glyph">{o.titleAr.charAt(0)}</span>}
                  <div className="offer-shade" />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="between" style={{ lineHeight: 1.2 }}>
                    <b style={{ fontSize: 12 }}>{o.titleAr}</b>
                    <span className="badge gold" style={{ fontSize: 10 }}>خصم {off}%</span>
                  </div>
                  <div className="row" style={{ gap: 7, marginTop: 4, lineHeight: 1.2 }}>
                    <b style={{ fontSize: 13, color: "#A8853F" }}>{toArabicNumber(o.priceEgp)} ج.م</b>
                    <span className="tiny" style={{ textDecoration: "line-through" }}>{toArabicNumber(was)} ج.م</span>
                  </div>
                  <button className="btn outline" style={{ marginTop: 6, padding: "5px 6px", fontSize: 10.5, width: "100%", lineHeight: 1.2 }} onClick={() => startBooking()}>احجزي الباقة</button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="lfoot" id="contact">
        <div className="between">
          <div className="tiny">Candles Clinics · {branch?.addressAr} · <span className="mono" dir="ltr">{branch?.phone}</span></div>
          <div className="row" style={{ gap: 8 }}>
            <a className="chip" style={{ padding: "5px 11px", fontSize: 10 }} href={`https://wa.me/${(branch?.phone ?? "").replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer">واتساب</a>
            <a className="chip" style={{ padding: "5px 11px", fontSize: 10 }} href={branch?.mapsUrl ?? "#contact"} target="_blank" rel="noreferrer">خريطة الفرع</a>
            <span className="tiny">جميع الحقوق محفوظة 2026</span>
          </div>
        </div>
      </div>
    </div>
  );
}
