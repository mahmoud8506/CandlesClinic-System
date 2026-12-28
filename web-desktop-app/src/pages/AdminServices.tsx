import { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../store";
import { AddServiceDialog, DeleteServiceDialog, EditServiceDialog } from "../components/AdminDialogs";

export default function AdminServices() {
  const store = useStore();
  const departments = [...store.seed.departments].sort((a, b) => a.sortOrder - b.sortOrder);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<{ id: string } | null>(null);
  const [toDelete, setToDelete] = useState<{ id: string; nameAr: string } | null>(null);

  const usedBy = (id: string) => store.seed.appointments.filter((a) => a.serviceId === id).length;
  const editTarget = editing ? store.seed.services.find((s) => s.id === editing.id) ?? null : null;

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
                      <button className="btn sm" onClick={() => setEditing({ id: s.id })}>تعديل</button>
                      <button className="btn sm danger-outline" onClick={() => setToDelete({ id: s.id, nameAr: s.nameAr })}>حذف</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="note">
          السعر بيتعدل من هنا وبيظهر فوراً على الموقع وشاشة السكرتيرة — الخدمة اللي عليها حجوزات مش بتتحذف.
          {" "}الخدمات دي نفسها موجودة جوه كل قسم في <Link className="lnk" to="/admin/departments">الأقسام والخدمات</Link>.
        </p>
      </div>

      <AddServiceDialog open={adding} onClose={() => setAdding(false)} />
      <EditServiceDialog service={editTarget} onClose={() => setEditing(null)} />
      <DeleteServiceDialog service={toDelete} onClose={() => setToDelete(null)} />
    </>
  );
}
