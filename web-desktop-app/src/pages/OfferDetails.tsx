import { Link, useParams } from "react-router-dom";
import { useStore } from "../store";
import { Back } from "../components/Back";

/** تفاصيل الباقة العلاجية — the approved design: name cover, saving badge, package details card. */
export default function OfferDetails() {
  const store = useStore();
  const { id = "" } = useParams();
  const offer = store.seed.offers.find((o) => o.id === id);
  if (!offer) {
    return <div className="content"><div className="card">العرض غير موجود. <Link className="lnk" to="/">الرئيسية</Link></div></div>;
  }
  const orig = offer.originalPriceEgp ?? offer.priceEgp;
  const save = orig > offer.priceEgp ? orig - offer.priceEgp : 0;
  const pct = orig > 0 ? Math.round((save / orig) * 100) : 0;
  const followUpFree = /متابعة مجانية/.test(offer.descriptionAr ?? "");

  return (
    <>
      <div className="topbar"><Back to="/" /><div><h1>تفاصيل الباقة العلاجية</h1></div></div>
      <div className="content">
        {/* The cover carries the package's own name — never an empty picture band. */}
        <div className="offer-hero">
          <span className="hero-t">{offer.titleAr}</span>
          {save ? <span className="offer-badge">وفر {save} ج.م · خصم {pct}%</span> : null}
        </div>

        <div className="b" style={{ fontSize: 15 }}>{offer.titleAr}</div>
        <div className="tiny">جلسات العناية:</div>
        <div className="t">• {offer.descriptionAr}</div>
        <div className="tiny">صالح للاستخدام حتى {offer.validUntil}</div>

        <div className="between" style={{ alignItems: "flex-end" }}>
          <div><div className="tiny">السعر الحالي:</div><div className="price">{offer.priceEgp} ج.م</div></div>
          {save ? <div style={{ textAlign: "left" }}><div className="tiny">بدلاً من:</div><div className="strike">{orig} ج.م</div></div> : null}
        </div>

        <div className="card" style={{ padding: "6px 14px" }}>
          <div className="b" style={{ fontSize: 13, padding: "8px 0" }}>تفاصيل الباقة</div>
          <div className="between" style={{ padding: "8px 0", borderTop: "1px solid var(--line)" }}><span className="tiny">عدد الجلسات</span><b style={{ fontSize: 12.5 }}>{offer.sessionsCount} جلسات</b></div>
          <div className="between" style={{ padding: "8px 0", borderTop: "1px solid var(--line)" }}><span className="tiny">الصلاحية</span><b style={{ fontSize: 12.5 }}>حتى {offer.validUntil}</b></div>
          {save ? <div className="between" style={{ padding: "8px 0", borderTop: "1px solid var(--line)" }}><span className="tiny">قيمة الخصم</span><b style={{ fontSize: 12.5 }}>{save} ج.م</b></div> : null}
          {followUpFree ? <div className="between" style={{ padding: "8px 0", borderTop: "1px solid var(--line)" }}><span className="tiny">المتابعة بين الجلسات</span><b style={{ fontSize: 12.5 }}>مجانية</b></div> : null}
        </div>

        <Link className="btn gold" style={{ width: "100%" }} to={`/offers/${offer.id}/book`}>اختاري الباقة والمتابعة للحجز</Link>
      </div>
    </>
  );
}
