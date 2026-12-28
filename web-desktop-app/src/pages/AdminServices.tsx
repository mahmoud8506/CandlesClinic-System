import { useState } from "react";
import { useStore } from "../store";
import { Confirm, Field, Modal } from "../components/Modal";

export default function AdminServices() {
  const store = useStore();
  const departments = [...store.seed.departments].sort((a, b) => a.sortOrder - b.sortOrder);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<{ id: string; nameAr: string; priceEgp: number; durationMinutes: number; departmentId: string } | null>(null);
  const [toDelete, setToDelete] = useState<{ id: string; nameAr: string } | null>(null);
  const [blocked, setBlocked] = useState<string | null>(null);
  const [form, setForm] = useState({ nameAr: "", priceEgp: "", durationMinutes: "30", departmentId: departments[0]?.id ?? "" });

  const usedBy = (id: string) => store.seed.appointments.filter((a) => a.serviceId === id).length;

  const submitAdd = () => {
    const price = Number(form.priceEgp);
    const duration = Number(form.durationMinutes);
    if (!form.nameAr.trim() || !price || !duration || !form.departmentId) return;
    store.addService({ nameAr: form.nameAr.trim(), priceEgp: price, durationMinutes: duration, departmentId: form.departmentId });
    setForm({ nameAr: "", priceEgp: "", durationMinutes: "30", departmentId: departments[0]?.id ?? "" });
    setAdding(false);
  };

  return (
    <>
      <div className="topbar">
        <div><h1>الخدمات والأسعار</h1>
          <div className="sub">{store.seed.services.length} خدمة · السعر والمدة من بيانات العيادة</div></div>
        <div className="grow" />
        <button className="btn gold" onClick={() => setAdding(true)}>+ إضافة خدمة</button>
      </div>
      <div className="content">
        <div className="card">
          <table>
            <thead><tr><th>الخدمة</th><th>القسم</th><th>السعر</th><th>المدة</th><th>الحجوزات</th><th>الحالة</th><th>إجراءات</th></tr></thead>
            <tbody>
              {store.seed.services.length === 0 ? <tr><td colSpan={7} className="empty-cell">مفيش خدمات بعد — أضف خدمة بسعرها ومدةها.</td></tr> : null}
              {store.seed.services.map((s) => (
                <tr key={s.id}>
                  <td><b>{s.nameAr}</b></td>
                  <td>
                    <div className="field" style={{ padding: "6px 8px", display: "inline-flex" }}>
                      <select value={s.departmentId} onChange={(e) => { store.moveService(s.id, e.target.value); store.notify("تم نقل الخدمة للقسم الجديد"); }}>
                        {departments.map((d) => <option key={d.id} value={d.id}>{d.nameAr}</option>)}
                      </select>
                    </div>
                  </td>
                  <td className="mono">{s.priceEgp} ج.م</td>
                  <td className="mono">{s.durationMinutes} دقيقة</td>
                  <td className="mono">{usedBy(s.id)}</td>
                  <td><span className={`badge ${s.isActive ? "green" : "grey"}`}>{s.isActive ? "مفعّلة" : "متوقفة"}</span></td>
                  <td>
                    <div className="row-actions">
                      <button className="btn sm" onClick={() => setEditing({ id: s.id, nameAr: s.nameAr, priceEgp: s.priceEgp, durationMinutes: s.durationMinutes, departmentId: s.departmentId })}>تعديل</button>
                      <button className="btn sm danger-outline" onClick={() => setToDelete({ id: s.id, nameAr: s.nameAr })}>حذف</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="note">السعر بيتعدل من هنا وبيظهر فوراً على الموقع وشاشة السكرتيرة — الخدمة اللي عليها حجوزات مش بتتحذف.</p>
      </div>

      <Modal open={adding} title="إضافة خدمة" sub="السعر والمدة بيظهروا للمريضة في الحجز"
        onClose={() => setAdding(false)}
        footer={<><button className="btn" onClick={() => setAdding(false)}>إلغاء</button>
          <button className="btn gold" disabled={!form.nameAr.trim() || !form.priceEgp} onClick={submitAdd}>حفظ الخدمة</button></>}>
        <Field label="اسم الخدمة"><input value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} placeholder="مثال: جلسة ليزر إزالة الشعر" /></Field>
        <div className="form-grid">
          <Field label="السعر (ج.م)"><input type="number" min={0} value={form.priceEgp} onChange={(e) => setForm({ ...form, priceEgp: e.target.value })} /></Field>
          <Field label="المدة (دقيقة)"><input type="number" min={5} step={5} value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} /></Field>
        </div>
        <Field label="القسم">
          <select value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.nameAr}</option>)}
          </select>
        </Field>
      </Modal>

      <Modal open={!!editing} title="تعديل الخدمة" onClose={() => setEditing(null)}
        footer={<><button className="btn" onClick={() => setEditing(null)}>إلغاء</button>
          <button className="btn gold" onClick={() => {
            if (!editing) return;
            store.updateService(editing.id, { nameAr: editing.nameAr, priceEgp: Number(editing.priceEgp), durationMinutes: Number(editing.durationMinutes) });
            store.moveService(editing.id, editing.departmentId);
            setEditing(null);
          }}>حفظ</button></>}>
        {editing ? (
          <>
            <Field label="اسم الخدمة"><input value={editing.nameAr} onChange={(e) => setEditing({ ...editing, nameAr: e.target.value })} /></Field>
            <div className="form-grid">
              <Field label="السعر (ج.م)"><input type="number" value={editing.priceEgp} onChange={(e) => setEditing({ ...editing, priceEgp: Number(e.target.value) })} /></Field>
              <Field label="المدة (دقيقة)"><input type="number" step={5} value={editing.durationMinutes} onChange={(e) => setEditing({ ...editing, durationMinutes: Number(e.target.value) })} /></Field>
            </div>
            <Field label="القسم">
              <select value={editing.departmentId} onChange={(e) => setEditing({ ...editing, departmentId: e.target.value })}>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.nameAr}</option>)}
              </select>
            </Field>
          </>
        ) : null}
      </Modal>

      <Confirm open={!!toDelete} title="حذف الخدمة" danger confirmLabel="احذف الخدمة"
        message={toDelete ? (
          <>هتحذف <b>{toDelete.nameAr}</b>. عليها <b>{usedBy(toDelete.id)}</b> حجز.
            {usedBy(toDelete.id) > 0 ? " الحذف هيتوقف لأن الحجوزات دي هتفضل معلّقة." : " مفيش حجوزات عليها، فالحذف نهائي."}</>
        ) : null}
        onConfirm={() => {
          if (!toDelete) return;
          const res = store.deleteService(toDelete.id);
          if (!res.ok) setBlocked(res.reason ?? "مش هينفع الحذف");
        }}
        onClose={() => setToDelete(null)} />

      <Modal open={!!blocked} title="الحذف اتوقف" onClose={() => setBlocked(null)}
        footer={<button className="btn gold" onClick={() => setBlocked(null)}>تمام</button>}>
        <div className="confirm-body">{blocked}</div>
      </Modal>
    </>
  );
}
