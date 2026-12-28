import { useState } from "react";
import { useStore } from "../store";

const FAQ = [
  { q: "ما هي سياسة إلغاء أو تعديل الموعد؟", a: "يمكنك تعديل أو إلغاء الموعد مجاناً قبل الموعد بـ 4 ساعات على الأقل من خلال شاشة «مواعيدي» بالضغط على «تعديل الموعد» أو «إلغاء الحجز»." },
  { q: "هل يتوفر دفع إلكتروني في العيادة؟", a: "الدفع يتم حالياً في العيادة نقداً أو بالكارت. الدفع الأونلاين والتقسيط غير مفعّلين في هذه النسخة." },
  { q: "هل يمكنني الحجز لفرد آخر من عائلتي؟", a: "نعم، من شاشة «الملف الطبي» أضيفي أفراد العائلة ثم احجزي لهم." },
];

/** الدعم والمساعدة — the approved sheet. */
export default function Support() {
  const store = useStore();
  const branch = store.seed.branches.find((b) => b.id === "br-mansoura") ?? store.seed.branches[0];
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<number | null>(0);
  const list = FAQ.filter((f) => !q.trim() || f.q.includes(q.trim()) || f.a.includes(q.trim()));
  const mapUrl = branch ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(branch.addressAr)}` : "https://www.google.com/maps";

  return (
    <>
      <div className="topbar"><div><h1>الدعم والمساعدة</h1></div></div>
      <div className="content">
        <div className="field"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحثي عن سؤال..." /></div>

        <div className="card">
          <div className="card-head"><h2>أسئلة متكررة</h2></div>
          {list.length === 0 ? <div className="empty-cell">لا يوجد سؤال مطابق.</div> : null}
          {list.map((f, i) => (
            <div key={f.q} style={{ borderTop: i ? "1px solid var(--line)" : "none", paddingTop: i ? 8 : 0, marginTop: i ? 8 : 0 }}>
              <button className="faq-q" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>
                <span>{f.q}</span><span aria-hidden>{open === i ? "⌃" : "⌄"}</span>
              </button>
              {open === i ? <div className="tiny" style={{ paddingBottom: 4, lineHeight: 1.9 }}>{f.a}</div> : null}
            </div>
          ))}
        </div>

        <div className="card">
          <div className="card-head"><h2>موقع العيادة</h2></div>
          <b style={{ fontSize: 13 }}>{branch?.nameAr ?? "الفرع الرئيسي"} - المنصورة</b>
          <div className="tiny" style={{ marginTop: 4 }}>{branch?.addressAr}</div>
          <div className="map-box" aria-hidden><span>📍</span></div>
          <a className="btn sm" style={{ display: "block", textAlign: "center", marginTop: 8 }} href={mapUrl} target="_blank" rel="noreferrer">فتح في خرائط جوجل (Google Maps)</a>
        </div>

        <a className="btn green" style={{ width: "100%" }} href={`https://wa.me/${(store.seed.settings as { whatsapp?: string } | undefined)?.whatsapp ?? ""}`} target="_blank" rel="noreferrer">تحدثي معنا مباشرة عبر واتساب</a>
        <div className="tiny" style={{ textAlign: "center", marginTop: 8 }}>أو اتصلي بنا على رقم الاستقبال الموضح في صفحة العيادة</div>
      </div>
    </>
  );
}
