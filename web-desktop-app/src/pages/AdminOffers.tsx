import { useState } from "react";
import { useStore } from "../store";
import { Confirm, Field, Modal } from "../components/Modal";
import { Fab } from "../components/Fab";
import { toArabicDate, toArabicNumber } from "../../../core/src";

export default function AdminOffers() {
  const store = useStore();
  const offers = store.seed.offers;
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<{ id: string; name: string } | null>(null);
  const [blocked, setBlocked] = useState<string | null>(null);
  const empty = { titleAr: "", priceEgp: "", originalPriceEgp: "", sessionsCount: "6", validUntil: "2027-12-31", serviceId: "" };
  const [form, setForm] = useState(empty);

  const editingOffer = offers.find((o) => o.id === editing) ?? null;
  const soldTo = (id: string) => store.seed.purchasedPackages.filter((p) => p.offerId === id).length;

  return (
    <>
      <div className="topbar">
        <div><h1>العروض والباقات</h1>
          <div className="sub">{offers.length} عروض · {offers.reduce((s, o) => s + o.sessionsCount, 0)} جلسة</div></div>
        <div className="grow" />
      </div>
      <div className="content">
        {offers.length === 0 ? <div className="card"><b style={{ fontSize: 13 }}>لا توجد باقات بعد</b><div className="tiny" style={{ marginTop: 6 }}>ابدأ بزر الإضافة تحت.</div></div> : null}
        <div className="grid g3">
          {offers.map((o) => {
            const was = o.originalPriceEgp ?? o.priceEgp;
            const off = Math.round(((was - o.priceEgp) * 100) / was);
            return (
              <div className="card" key={o.id}>
                <div className="between">
                  <b style={{ fontSize: 13 }}>{o.titleAr}</b>
                  <span className="badge gold">خصم {off}%</span>
                </div>
                <div className="tiny" style={{ marginTop: 6 }}>{o.descriptionAr}</div>
                <div className="row" style={{ marginTop: 10 }}>
                  <b style={{ fontSize: 18, color: "var(--accent-deep)" }}>{toArabicNumber(o.priceEgp)} ج.م</b>
                  <span className="tiny" style={{ textDecoration: "line-through" }}>{toArabicNumber(was)} ج.م</span>
                </div>
                <div className="tiny" style={{ marginTop: 6 }}>{o.sessionsCount} جلسات · ساري حتى {toArabicDate(o.validUntil ?? "")}</div>
                <div className="between" style={{ marginTop: 10 }}>
                  <span className={`badge ${o.isActive ? "green" : "grey"}`}>{o.isActive ? "مفعّل" : "متوقف"}</span>
                  <div className="row-actions">
                    <button className="btn sm" disabled={!store.canAction("services.manage", "edit")} onClick={() => setEditing(o.id)}>تعديل</button>
                    <button className="btn sm danger-outline" disabled={!store.canAction("services.manage", "delete")} onClick={() => setToDelete({ id: o.id, name: o.titleAr })}>حذف</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <p className="note">الباقة اللي اتباعت لعميلة مش بتتحذف — عشان جلساتها تفضل محفوظة.</p>
      </div>

      <Modal open={adding} title="إضافة باقة" sub="السعر قبل وبعد الخصم وعدد الجلسات" onClose={() => setAdding(false)}
        footer={<><button className="btn" onClick={() => setAdding(false)}>إلغاء</button>
          <button className="btn gold" disabled={!form.titleAr.trim() || !form.priceEgp || !form.serviceId} onClick={() => {
            const svc = store.seed.services.find((x) => x.id === form.serviceId);
            store.addOffer({
              titleAr: form.titleAr.trim(), priceEgp: Number(form.priceEgp),
              originalPriceEgp: Number(form.originalPriceEgp) || Number(form.priceEgp),
              sessionsCount: Number(form.sessionsCount) || 1, validUntil: form.validUntil,
              serviceId: form.serviceId, departmentId: svc?.departmentId,
            });
            setAdding(false);
          }}>حفظ الباقة</button></>}>
        <Field label="اسم الباقة"><input value={form.titleAr} onChange={(e) => setForm({ ...form, titleAr: e.target.value })} placeholder="باقة 6 جلسات ليزر" /></Field>
        <Field label="الخدمة التي تبيعها الباقة" hint="الجلسة الأولى والأطباء يتبعون الخدمة دي">
          <select value={form.serviceId} onChange={(e) => setForm({ ...form, serviceId: e.target.value })}>
            <option value="">اختاري الخدمة</option>
            {store.seed.services.filter((x) => x.isActive).map((x) => (
              <option key={x.id} value={x.id}>{x.nameAr} · {x.priceEgp} ج.م</option>
            ))}
          </select>
        </Field>
        <div className="form-grid">
          <Field label="السعر بعد الخصم"><input type="number" value={form.priceEgp} onChange={(e) => setForm({ ...form, priceEgp: e.target.value })} /></Field>
          <Field label="السعر قبل الخصم"><input type="number" value={form.originalPriceEgp} onChange={(e) => setForm({ ...form, originalPriceEgp: e.target.value })} /></Field>
          <Field label="عدد الجلسات"><input type="number" value={form.sessionsCount} onChange={(e) => setForm({ ...form, sessionsCount: e.target.value })} /></Field>
          <Field label="ساري حتى"><input type="date" value={form.validUntil} onChange={(e) => setForm({ ...form, validUntil: e.target.value })} /></Field>
        </div>
      </Modal>

      <Modal open={!!editingOffer} title="تعديل الباقة" onClose={() => setEditing(null)}
        footer={<button className="btn gold" onClick={() => setEditing(null)}>تمام</button>}>
        {editingOffer ? (
          <>
            <Field label="اسم الباقة"><input value={editingOffer.titleAr} onChange={(e) => store.updateOffer(editingOffer.id, { titleAr: e.target.value })} /></Field>
            <Field label="الخدمة التي تبيعها الباقة">
              <select value={editingOffer.serviceId ?? ""} onChange={(e) => {
                const svc = store.seed.services.find((x) => x.id === e.target.value);
                store.updateOffer(editingOffer.id, { serviceId: e.target.value || null, departmentId: svc?.departmentId ?? null });
              }}>
                <option value="">بدون خدمة (زي القديم)</option>
                {store.seed.services.filter((x) => x.isActive).map((x) => (
                  <option key={x.id} value={x.id}>{x.nameAr} · {x.priceEgp} ج.م</option>
                ))}
              </select>
            </Field>
            <div className="form-grid">
              <Field label="السعر بعد الخصم"><input type="number" value={editingOffer.priceEgp} onChange={(e) => store.updateOffer(editingOffer.id, { priceEgp: Number(e.target.value) })} /></Field>
              <Field label="السعر قبل الخصم"><input type="number" value={editingOffer.originalPriceEgp ?? editingOffer.priceEgp} onChange={(e) => store.updateOffer(editingOffer.id, { originalPriceEgp: Number(e.target.value) })} /></Field>
              <Field label="عدد الجلسات"><input type="number" value={editingOffer.sessionsCount} onChange={(e) => store.updateOffer(editingOffer.id, { sessionsCount: Number(e.target.value) })} /></Field>
              <Field label="ساري حتى"><input type="date" value={editingOffer.validUntil} onChange={(e) => store.updateOffer(editingOffer.id, { validUntil: e.target.value })} /></Field>
            </div>
          </>
        ) : null}
      </Modal>

      <Confirm open={!!toDelete} title="حذف الباقة" danger confirmLabel="احذف الباقة"
        message={toDelete ? (
          <>سيتم حذف باقة <b>{toDelete.name}</b>. متباعة لـ<b>{soldTo(toDelete.id)}</b> عميلة.
            {soldTo(toDelete.id) > 0 ? " الحذف سيتوقف عشان الجلسات متضيعش." : " لم يشترها أحد، فالحذف نهائي."}</>
        ) : null}
        onConfirm={() => {
          if (!toDelete) return;
          const r = store.deleteOffer(toDelete.id);
          if (!r.ok) setBlocked(r.reason ?? "لا يمكن الحذف");
        }}
        onClose={() => setToDelete(null)} />

      <Modal open={!!blocked} title="الحذف اتوقف" onClose={() => setBlocked(null)}
        footer={<button className="btn gold" onClick={() => setBlocked(null)}>تمام</button>}>
        <div className="confirm-body">{blocked}</div>
      </Modal>
      <Fab label="إضافة باقة" onClick={() => setAdding(true)} />

    </>
  );
}
