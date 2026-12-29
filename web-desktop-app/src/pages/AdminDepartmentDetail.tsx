import { PlatformGlyph } from "../components/Icon";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useStore } from "../store";
import { AddServiceDialog, DeleteServiceDialog, DepartmentDialog, EditServiceDialog } from "../components/AdminDialogs";

/**
 * One department, opened: its own services with prices and durations, and the
 * place a service is added, edited or deleted from inside the department itself.
 */
export default function AdminDepartmentDetail() {
  const store = useStore();
  const { id = "" } = useParams();
  const department = store.seed.departments.find((d) => d.id === id);

  const [adding, setAdding] = useState(false);
  const [editingDept, setEditingDept] = useState(false);
  const [editingService, setEditingService] = useState<{ id: string } | null>(null);
  const [deleting, setDeleting] = useState<{ id: string; nameAr: string } | null>(null);

  if (!department) {
    return (
      <>
        <div className="topbar">
          <div><h1>القسم مش موجود</h1><div className="sub">يمكن اتحذف أو الرابط قديم.</div></div>
          <div className="grow" />
          <Link className="btn" to="/admin/departments">‹ كل الأقسام</Link>
        </div>
        <div className="content">
          <div className="card"><div className="empty-cell">ارجع لقائمة الأقسام واختار قسم من هناك.</div></div>
        </div>
      </>
    );
  }

  const services = store.seed.services
    .filter((s) => s.departmentId === department.id)
    .sort((a, b) => a.nameAr.localeCompare(b.nameAr, "ar"));
  const doctors = store.seed.doctors.filter((d) => d.departmentId === department.id);
  const bookingsOf = (serviceId: string) => store.seed.appointments.filter((a) => a.serviceId === serviceId).length;
  const priceRange = services.length
    ? `${Math.min(...services.map((s) => s.priceEgp))} – ${Math.max(...services.map((s) => s.priceEgp))} ج.م`
    : "—";
  const editTarget = editingService ? store.seed.services.find((s) => s.id === editingService.id) ?? null : null;

  return (
    <>
      <div className="topbar">
        <div>
          <Link className="lnk" to="/admin/departments" style={{ fontSize: 12 }}>‹ كل الأقسام</Link>
          <h1>{department.nameAr}</h1>
          <div className="sub">
            {services.length} خدمة · {doctors.length} أطباء · {priceRange}
            {department.isActive ? "" : " · القسم متوقف حالياً"}
          </div>
        </div>
        <div className="grow" />
        <div className="row-actions">
          <button className="btn" onClick={() => setEditingDept(true)}>تعديل القسم</button>
          <button className="btn" onClick={() => { store.toggleDepartment(department.id); store.notify(department.isActive ? "تم تعطيل القسم" : "تم تفعيل القسم"); }}>
            {department.isActive ? "تعطيل" : "تفعيل"}
          </button>
        </div>
      </div>

      <div className="content">
        {department.descriptionAr ? <p className="note" style={{ marginTop: 0 }}>{department.descriptionAr}</p> : null}

        <div className="card">
          <div className="card-head">
            <h2>خدمات القسم</h2>
            <div className="grow" />
          </div>
          {services.length === 0 ? (
            <div className="empty-cell">
              لا توجد خدمات في هذا القسم بعد.
            </div>
          ) : (
            <div className="svc-list">
              {services.map((s) => (
                <div className="svc-row" key={s.id}>
                  <div className="svc-main">
                    <div className="svc-name">{s.nameAr}</div>
                    <div className="svc-meta">{s.priceEgp} ج.م · {s.durationMinutes} دقيقة · {bookingsOf(s.id)} حجز</div>
                  </div>
                  <span className={`badge ${s.isActive ? "green" : "grey"}`}>{s.isActive ? "مفعّلة" : "متوقفة"}</span>
                  <div className="row-actions">
                    <button className="btn sm" onClick={() => setEditingService({ id: s.id })}>تعديل</button>
                    <button className="btn sm danger-outline" onClick={() => setDeleting({ id: s.id, nameAr: s.nameAr })}>حذف</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card" style={{ marginTop: 14 }}>
          <div className="card-head">
            <h2>أطباء القسم</h2>
            <div className="grow" />
            <Link className="btn sm" to="/admin/doctors">الأطباء والموظفون ‹</Link>
          </div>
          {doctors.length === 0 ? (
            <div className="empty-cell">لا يوجد أطباء في هذا القسم — أضف طبيب من صفحة «الأطباء والموظفون» واختار القسم ده.</div>
          ) : (
            <div className="svc-list">
              {doctors.map((d) => (
                <div className="svc-row" key={d.id}>
                  <div className="svc-main">
                    <div className="svc-name">{d.fullNameAr}</div>
                    <div className="svc-meta">
                      {d.titleAr} · {store.seed.branches.find((b) => b.id === d.branchId)?.nameAr ?? ""}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* The add action lives inside the department, as an icon-first button. */}
      <button className="fab" onClick={() => setAdding(true)} aria-label="إضافة خدمة" title="إضافة خدمة">
        <PlatformGlyph name="add" size={24}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        </PlatformGlyph>
      </button>

      <AddServiceDialog open={adding} departmentId={department.id} onClose={() => setAdding(false)} />
      <EditServiceDialog service={editTarget} onClose={() => setEditingService(null)} />
      <DeleteServiceDialog service={deleting} onClose={() => setDeleting(null)} />
      <DepartmentDialog department={editingDept ? department : null} onClose={() => setEditingDept(false)} />
    </>
  );
}
