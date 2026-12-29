import { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../store";
import { AddServiceDialog, DeleteServiceDialog, EditServiceDialog } from "../components/AdminDialogs";
import { Fab } from "../components/Fab";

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
      </div>
      <div className="content">
        <div className="card">
          <div className="svc-list">
            {store.seed.services.length === 0 ? <div className="empty-cell">لا توجد خدمات بعد.</div> : null}
            {store.seed.services.map((s) => (
              <div className="svc-row" key={s.id}>
                <div className="svc-main">
                  <div className="svc-name">{s.nameAr}</div>
                  <div className="svc-meta">{s.priceEgp} ج.م · {s.durationMinutes} دقيقة · {usedBy(s.id)} خدمة محجوزة</div>
                  <div className="field" style={{ padding: "6px 8px", display: "inline-flex", marginTop: 6 }}>
                    <select value={s.departmentId} onChange={(e) => { store.moveService(s.id, e.target.value); store.notify("تم نقل الخدمة للقسم الجديد"); }}>
                      {departments.map((d) => <option key={d.id} value={d.id}>{d.nameAr}</option>)}
                    </select>
                  </div>
                </div>
                <span className={`badge ${s.isActive ? "green" : "grey"}`}>{s.isActive ? "مفعّلة" : "متوقفة"}</span>
                <div className="row-actions">
                  <button className="btn sm" disabled={!store.canAction("services.manage", "edit")} onClick={() => { store.updateService(s.id, { isActive: !s.isActive }); store.notify(s.isActive ? "تم إيقاف الخدمة" : "تم تفعيل الخدمة"); }}>
                    {s.isActive ? "إيقاف" : "تفعيل"}
                  </button>
                  <button className="btn sm" disabled={!store.canAction("services.manage", "edit")} onClick={() => setEditing({ id: s.id })}>تعديل</button>
                  <button className="btn sm danger-outline" disabled={!store.canAction("services.manage", "delete")} onClick={() => setToDelete({ id: s.id, nameAr: s.nameAr })}>حذف</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Fab label="إضافة خدمة" onClick={() => setAdding(true)} />
      <AddServiceDialog open={adding} onClose={() => setAdding(false)} />
      <EditServiceDialog service={editTarget} onClose={() => setEditing(null)} />
      <DeleteServiceDialog service={toDelete} onClose={() => setToDelete(null)} />
    </>
  );
}
