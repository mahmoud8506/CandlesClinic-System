import { Link, useParams } from "react-router-dom";
import { useStore } from "../store";

/** تفاصيل الباقة العلاجية — the approved sheet. */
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
  const lines = offer.descriptionAr ? offer.descriptionAr.split(/[.،\n]+/).map((s) => s.trim()).filter(Boolean) : [];

  return (
    <>
      <div className="topbar"><div><Link className="lnk tiny" to="/">‹ الرئيسية</Link><h1>تفاصيل الباقة العلاجية</h1></div></div>
      <div className="content">
        <div className="card" style={{ padding: 0, overflow: "hidden" }}>
          <div className="offer-hero" aria-hidden>
            <span className="offer-badge">{save ? `وفر ${save} ج.م · خصم ${pct}%` : "عرض العيادة"}</span>
          </div>
          <div style={{ padding: 12 }}>
            <b style={{ fontSize: 14 }}>{offer.titleAr}</b>
            <div className="tiny" style={{ marginTop: 8 }}>جلسات العناية:</div>
            <ul style={{ margin: "4px 0 0", paddingInlineStart: 18, fontSize: 12.5, lineHeight: 1.9 }}>
              <li>{offer.sessionsCount} جلسات ضمن الباقة</li>
              {lines.map((l) => <li key={l}>{l}</li>)}
            </ul>
            <div className="tiny" style={{ marginTop: 8 }}>صالح للاستخدام حتى {offer.validUntil}</div>
            <div className="row" style={{ marginTop: 12, justifyContent: "space-between", alignItems: "flex-end" }}>
              <div><div className="tiny">السعر الحالي:</div><b style={{ fontSize: 16 }}>{offer.priceEgp} ج.م</b></div>
              {save ? <div style={{ textAlign: "left" }}><div className="tiny">بدلاً من:</div><s className="muted" style={{ fontSize: 12.5 }}>{orig} ج.م</s></div> : null}
            </div>
          </div>
        </div>
        <Link className="btn gold" style={{ width: "100%" }} to={`/offers/${offer.id}/book`}>اختاري الباقة والمتابعة للحجز</Link>
      </div>
    </>
  );
}
