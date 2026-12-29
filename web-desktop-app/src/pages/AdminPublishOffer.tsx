import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "../store";
import { toArabicNumber, toArabicDate, toArabicDigits } from "../../../core/src";

/** نشر عرض: عنوان، خدمة من خدمات العيادة، سعر قبل وبعد، خصم محسوب، مدة، ومفتاح الظهور في صفحة البداية. */
export default function AdminPublishOffer() {
  const store = useStore();
  const navigate = useNavigate();
  const services = store.seed.services.filter((s) => s.isActive);
  const [title, setTitle] = useState("");
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [before, setBefore] = useState("");
  const [after, setAfter] = useState("");
  const [from, setFrom] = useState(store.rules.demoDay);
  const [until, setUntil] = useState("");
  const [showOnHome, setShowOnHome] = useState(true);

  const discount = useMemo(() => {
    const b = Number(before);
    const a = Number(after);
    if (!b || !a || a >= b) return 0;
    return Math.round(((b - a) / b) * 100);
  }, [before, after]);

  const ready = title.trim() && serviceId && Number(after) > 0 && until;

  const save = (publish: boolean) => {
    const id = store.addOffer({
      titleAr: title.trim(),
      priceEgp: Number(after),
      originalPriceEgp: Number(before) || Number(after),
      sessionsCount: 1,
      validUntil: until,
      serviceId,
      departmentId: services.find((s) => s.id === serviceId)?.departmentId,
    });
    store.updateOffer(id, { isActive: publish && showOnHome });
    store.notify(publish ? "تم نشر العرض" : "تم حفظ العرض كمسودة");
    navigate("/admin/offers");
  };

  return (
    <>
      <div className="topbar">
        <div><h1>نشر عرض</h1><div className="sub">العرض بيظهر في صفحة البداية وفي العروض والباقات</div></div>
        <div className="grow" />
      </div>
      <div className="content">
        <div className="card">
          <div className="card-head"><h2>بيانات العرض</h2></div>

          <div className="tiny">عنوان العرض</div>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="باقة ٦ جلسات ليزر"
            style={{ width: "100%", marginTop: 6, padding: "10px 12px", borderRadius: 12, border: "1px solid var(--border)", fontFamily: "inherit", fontSize: 13 }} />

          <div className="tiny" style={{ marginTop: 12 }}>الخدمة</div>
          <div className="row" style={{ gap: 8, flexWrap: "wrap", marginTop: 6 }}>
            {services.map((s) => (
              <button key={s.id} className={`chip${serviceId === s.id ? " on" : ""}`} onClick={() => setServiceId(s.id)}>{s.nameAr}</button>
            ))}
          </div>

          <div className="row" style={{ gap: 10, marginTop: 12 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="tiny">السعر قبل</div>
              <input value={before} onChange={(e) => setBefore(e.target.value.replace(/[^\d]/g, ""))} inputMode="numeric" placeholder="٥٤٠٠"
                style={{ width: "100%", marginTop: 6, padding: "10px 12px", borderRadius: 12, border: "1px solid var(--border)", fontFamily: "inherit", fontSize: 13 }} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="tiny">السعر بعد</div>
              <input value={after} onChange={(e) => setAfter(e.target.value.replace(/[^\d]/g, ""))} inputMode="numeric" placeholder="٤٥٠٠"
                style={{ width: "100%", marginTop: 6, padding: "10px 12px", borderRadius: 12, border: "1px solid var(--border)", fontFamily: "inherit", fontSize: 13 }} />
            </div>
          </div>

          <div className="between" style={{ marginTop: 12, padding: "10px 12px", borderRadius: 12, background: "#FDF3F6" }}>
            <span className="tiny">الخصم المحسوب</span>
            <b style={{ fontSize: 14 }}>{toArabicNumber(discount)}٪</b>
          </div>

          <div className="row" style={{ gap: 10, marginTop: 12 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="tiny">يبدأ</div>
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)}
                style={{ width: "100%", marginTop: 6, padding: "10px 12px", borderRadius: 12, border: "1px solid var(--border)", fontFamily: "inherit", fontSize: 13 }} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="tiny">ينتهي</div>
              <input type="date" value={until} onChange={(e) => setUntil(e.target.value)}
                style={{ width: "100%", marginTop: 6, padding: "10px 12px", borderRadius: 12, border: "1px solid var(--border)", fontFamily: "inherit", fontSize: 13 }} />
            </div>
          </div>

          <div className="between" style={{ marginTop: 14 }}>
            <span style={{ fontSize: 12, fontWeight: 700 }}>يظهر في صفحة البداية</span>
            <button className={`chip${showOnHome ? " on" : ""}`} onClick={() => setShowOnHome((v) => !v)}>{showOnHome ? "ظاهر" : "مخفي"}</button>
          </div>
        </div>

        <div className="card">
          <div className="card-head"><h2>كما سيظهر للزائرة</h2></div>
          <div className="between" style={{ alignItems: "flex-start", gap: 10 }}>
            <div style={{ minWidth: 0 }}>
              <div className="svc-name">{title.trim() || "عنوان العرض"}</div>
              <div className="svc-meta">{services.find((s) => s.id === serviceId)?.nameAr ?? ""}</div>
              <div className="row" style={{ gap: 8, alignItems: "baseline", marginTop: 6 }}>
                <b style={{ fontSize: 14 }}>{toArabicNumber(Number(after) || 0)} ج.م</b>
                {Number(before) > Number(after) ? <span className="tiny" style={{ textDecoration: "line-through" }}>{toArabicNumber(Number(before))} ج.م</span> : null}
              </div>
            </div>
            {discount > 0 ? <span className="badge gold">خصم {toArabicNumber(discount)}٪</span> : null}
          </div>
          {until ? <div className="tiny" style={{ marginTop: 8 }}>ساري حتى {toArabicDate(until)}</div> : null}
        </div>

        <div className="row" style={{ gap: 8 }}>
          <button className="btn gold" disabled={!ready} onClick={() => save(true)}>نشر العرض</button>
          <button className="btn" disabled={!title.trim()} onClick={() => save(false)}>حفظ كمسودة</button>
        </div>
        {!ready ? <div className="tiny">لازم عنوان وخدمة وسعر بعد وتاريخ نهاية عشان تقدر تنشر. عندك {toArabicDigits(services.length)} خدمة متاحة.</div> : null}
      </div>
    </>
  );
}
