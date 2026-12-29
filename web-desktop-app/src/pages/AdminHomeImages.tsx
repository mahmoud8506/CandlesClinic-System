import { useRef, useState } from "react";
import { useStore } from "../store";
import { toArabicDigits } from "../../../core/src";
import { Modal } from "../components/Modal";

/** صور صفحة البداية: صورة الغلاف، وبعدها صور الأقسام بترتيب ظهورها على الصفحة. */
export default function AdminHomeImages() {
  const store = useStore();
  const [sheetFor, setSheetFor] = useState<"cover" | string | null>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  const departments = [...store.seed.departments].sort((a, b) => a.sortOrder - b.sortOrder);
  const withImage = departments.filter((d) => d.imageFile);

  const readFile = (file: File | undefined, apply: (url: string) => void) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => apply(String(reader.result));
    reader.readAsDataURL(file);
  };

  const apply = (url: string) => {
    if (sheetFor === "cover") store.setHomeCover(url);
    else if (sheetFor) store.updateDepartment(sheetFor, { imageFile: url });
    setSheetFor(null);
  };

  return (
    <>
      <div className="topbar">
        <div><h1>صور صفحة البداية</h1>
          <div className="sub">صورة الغلاف أولًا، وبعدها صور الأقسام بترتيب ظهورها</div></div>
        <div className="grow" />
      </div>
      <div className="content">
        <div className="card">
          <div className="card-head"><h2>صورة الغلاف</h2><div className="grow" /><span className="badge grey">الأولى</span></div>
          {store.seed.homeCover ? (
            <div style={{ position: "relative", borderRadius: 14, overflow: "hidden", border: "1px solid var(--border)", height: 150 }}>
              <img src={store.seed.homeCover} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
              <span className="badge" style={{ position: "absolute", insetInlineStart: 9, top: 9 }}>تظهر أعلى الصفحة</span>
              <div className="row-actions" style={{ position: "absolute", insetInlineEnd: 9, bottom: 9 }}>
                <button className="btn sm" onClick={() => setSheetFor("cover")}>تغيير</button>
                <button className="btn sm danger-outline" onClick={() => store.setHomeCover(null)}>حذف</button>
              </div>
            </div>
          ) : (
            <button className="btn gold" onClick={() => setSheetFor("cover")}>+ إضافة صورة الغلاف</button>
          )}
          <div className="tiny" style={{ marginTop: 8 }}>مقاس مقترح ١٦٠٠×٩٠٠. الصورة تُقصّ تلقائيًا لتناسب الإطار دون تشويه.</div>
        </div>

        <div className="card">
          <div className="card-head"><h2>صور الأقسام</h2><div className="grow" /><span className="badge grey">{toArabicDigits(withImage.length)} صور</span></div>
          <div className="svc-list">
            {departments.map((d) => (
              <div className="svc-row" key={d.id}>
                <div style={{ width: 56, height: 56, borderRadius: 12, overflow: "hidden", border: "1px solid var(--border)", background: "#FDF3F6", display: "grid", placeItems: "center", flex: "0 0 auto" }}>
                  {d.imageFile ? <img src={d.imageFile} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <span style={{ color: "var(--plum)", fontSize: 18 }}>✦</span>}
                </div>
                <div className="svc-main">
                  <div className="svc-name">{d.nameAr}</div>
                  <div className="svc-meta">{d.imageFile ? "تظهر في كارت القسم" : "بدون صورة — يظهر حرف القسم"}</div>
                </div>
                <div className="row-actions">
                  <button className="btn sm" onClick={() => setSheetFor(d.id)} aria-label="تغيير الصورة">{d.imageFile ? "تغيير" : "إضافة"}</button>
                  <button className="btn sm" onClick={() => store.moveDepartment(d.id, -1)} aria-label="أعلى">▲</button>
                  <button className="btn sm" onClick={() => store.moveDepartment(d.id, 1)} aria-label="أسفل">▼</button>
                  {d.imageFile ? <button className="btn sm danger-outline" onClick={() => store.updateDepartment(d.id, { imageFile: "" })} aria-label="حذف الصورة">✕</button> : null}
                </div>
              </div>
            ))}
          </div>
          <div className="tiny" style={{ marginTop: 8 }}>الترتيب هنا هو ترتيب الظهور على الصفحة: ▲ و▼ للنقل، و✕ للحذف. الحذف يترك مكانه للقسم التالي بلا فراغ.</div>
        </div>
      </div>

      <input ref={galleryRef} type="file" accept="image/*" style={{ display: "none" }}
        onChange={(e) => readFile(e.target.files?.[0], apply)} />
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" style={{ display: "none" }}
        onChange={(e) => readFile(e.target.files?.[0], apply)} />

      <Modal open={!!sheetFor} title="إضافة صورة" onClose={() => setSheetFor(null)}
        footer={<button className="btn" onClick={() => setSheetFor(null)}>إلغاء</button>}>
        <div className="svc-list">
          <button className="btn" onClick={() => galleryRef.current?.click()}>من معرض الصور</button>
          <button className="btn" onClick={() => cameraRef.current?.click()}>بالكاميرا</button>
        </div>
      </Modal>
    </>
  );
}
