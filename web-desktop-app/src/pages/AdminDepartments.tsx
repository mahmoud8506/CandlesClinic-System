import { useState } from "react";
import { useStore } from "../store";
import { Confirm, Field, Modal } from "../components/Modal";

export default function AdminDepartments() {
  const store = useStore();
  const departments = [...store.seed.departments].sort((a, b) => a.sortOrder - b.sortOrder);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<{ id: string; nameAr: string; descriptionAr: string } | null>(null);
  const [toDelete, setToDelete] = useState<{ id: string; nameAr: string } | null>(null);
  const [blocked, setBlocked] = useState<string | null>(null);
  const [form, setForm] = useState({ nameAr: "", descriptionAr: "" });

  const servicesOf = (id: string) => store.seed.services.filter((s) => s.departmentId === id).length;
  const doctorsOf = (id: string) => store.seed.doctors.filter((d) => d.departmentId === id).length;

  const submitAdd = () => {
    if (!form.nameAr.trim()) return;
    store.addDepartment({ nameAr: form.nameAr.trim(), descriptionAr: form.descriptionAr.trim() });
    setForm({ nameAr: "", descriptionAr: "" });
    setAdding(false);
  };

  return (
    <>
      <div className="topbar">
        <div><h1>الأقسام والخدمات</h1>
          <div className="sub">{departments.length} أقسام · {store.seed.services.length} خدمة</div></div>
        <div className="grow" />
        <button className="btn gold" onClick={() => { setForm({ nameAr: "", descriptionAr: "" }); setAdding(true); }}>+ إضافة قسم</button>
      </div>
      <div className="content">
        <div className="card">
          <table>
            <thead><tr><th>القسم</th><th>الخدمات</th><th>الأطباء</th><th>الترتيب</th><th>الحالة</th><th>إجراءات</th></tr></thead>
            <tbody>
              {departments.length === 0 ? <tr><td colSpan={6} className="empty-cell">مفيش أقسام بعد — ابدأ بـ«+ إضافة قسم» فوق.</td></tr> : null}
              {departments.map((d, i) => (
                <tr key={d.id}>
                  <td><b>{d.nameAr}</b><div className="tiny">{d.descriptionAr}</div></td>
                  <td className="mono">{servicesOf(d.id)}</td>
                  <td className="mono">{doctorsOf(d.id)}</td>
                  <td>
                    <div className="row-actions">
                      <button className="btn sm" disabled={i === 0} onClick={() => store.moveDepartment(d.id, -1)}>▲</button>
                      <button className="btn sm" disabled={i === departments.length - 1} onClick={() => store.moveDepartment(d.id, 1)}>▼</button>
                    </div>
                  </td>
                  <td><span className={`badge ${d.isActive ? "green" : "grey"}`}>{d.isActive ? "مفعّل" : "متوقف"}</span></td>
                  <td>
                    <div className="row-actions">
                      <button className="btn sm" onClick={() => setEditing({ id: d.id, nameAr: d.nameAr, descriptionAr: d.descriptionAr })}>تعديل</button>
                      <button className="btn sm" onClick={() => { store.toggleDepartment(d.id); store.notify(d.isActive ? "تم تعطيل القسم" : "تم تفعيل القسم"); }}>
                        {d.isActive ? "تعطيل" : "تفعيل"}
                      </button>
                      <button className="btn sm danger-outline" onClick={() => setToDelete({ id: d.id, nameAr: d.nameAr })}>حذف</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="note">القسم اللي فيه خدمات أو أطباء مش بيتحذف — بيتمنع بسبب واضح، عشان مايفضلش حد معلّق في الهوا.</p>
      </div>

      <Modal open={adding} title="إضافة قسم" sub="الاسم زي ما هيظهر للمرضى في الموقع"
        onClose={() => setAdding(false)}
        footer={<><button className="btn" onClick={() => setAdding(false)}>إلغاء</button>
          <button className="btn gold" disabled={!form.nameAr.trim()} onClick={submitAdd}>حفظ القسم</button></>}>
        <Field label="اسم القسم"><input value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} placeholder="مثال: الأسنان" /></Field>
        <Field label="وصف قصير"><textarea rows={3} value={form.descriptionAr} onChange={(e) => setForm({ ...form, descriptionAr: e.target.value })} placeholder="سطر واحد يوصف القسم" /></Field>
      </Modal>

      <Modal open={!!editing} title="تعديل القسم" onClose={() => setEditing(null)}
        footer={<><button className="btn" onClick={() => setEditing(null)}>إلغاء</button>
          <button className="btn gold" onClick={() => {
            if (!editing) return;
            store.updateDepartment(editing.id, { nameAr: editing.nameAr, descriptionAr: editing.descriptionAr });
            setEditing(null);
          }}>حفظ</button></>}>
        {editing ? (
          <>
            <Field label="اسم القسم"><input value={editing.nameAr} onChange={(e) => setEditing({ ...editing, nameAr: e.target.value })} /></Field>
            <Field label="وصف قصير"><textarea rows={3} value={editing.descriptionAr} onChange={(e) => setEditing({ ...editing, descriptionAr: e.target.value })} /></Field>
          </>
        ) : null}
      </Modal>

      <Confirm open={!!toDelete} title="حذف القسم" danger confirmLabel="احذف القسم"
        message={toDelete ? (
          <>هتحذف قسم <b>{toDelete.nameAr}</b>. فيه <b>{servicesOf(toDelete.id)}</b> خدمات و<b>{doctorsOf(toDelete.id)}</b> أطباء.
            {servicesOf(toDelete.id) + doctorsOf(toDelete.id) > 0
              ? " الحذف هيتوقف لأن فيه حاجات معلّقة عليه — لازم تنقلهم أو تحذفهم الأول."
              : " مفيش حاجة معلّقة عليه، فالحذف هيتم نهائي."}</>
        ) : null}
        onConfirm={() => {
          if (!toDelete) return;
          const res = store.deleteDepartment(toDelete.id);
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
