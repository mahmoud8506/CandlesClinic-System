import { useState } from "react";
import { useStore } from "../store";
import { toArabicDate, toArabicTime, todayIso } from "../../../core/src";
import { Confirm } from "../components/Modal";
import { AppointmentDialog } from "../components/AdminDialogs";

export default function AdminAppointments() {
  const store = useStore();
  const [branch, setBranch] = useState<string>("all");
  const [cancelFor, setCancelFor] = useState<{ id: string; label: string } | null>(null);
  const [deleteFor, setDeleteFor] = useState<{ id: string; label: string } | null>(null);
  const [status, setStatus] = useState<string>("all");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<{ id: string } | null>(null);
  const all = store.seed.appointments;
  const todayCount = all.filter((a) => a.appointmentDate === store.rules.demoDay).length;
  const list = all
    .filter((a) => branch === "all" || a.branchId === branch)
    .filter((a) => status === "all" || a.status === status)
    .sort((a, b) => a.appointmentDate.localeCompare(b.appointmentDate) || a.slotTime.localeCompare(b.slotTime));
  const statuses = Array.from(new Set(all.map((a) => a.status)));
  const revenue = list.filter((a) => a.status === "COMPLETED").reduce((s, a) => s + store.price(a.serviceId), 0);

  return (
    <>
      <div className="topbar">
        <div><h1>المواعيد</h1>
          <div className="sub">{toArabicDate(todayIso())} · {todayCount} موعداً في بيانات {toArabicDate(store.rules.demoDay)} · {all.length} في النظام كله</div></div>
        <div className="grow" />
        <button className="btn gold" onClick={() => setAdding(true)}>+ موعد جديد</button>
        <span className="badge gold">مدير النظام</span>
      </div>
      <div className="content">
        <div className="card soft between">
          <div className="row" style={{ gap: 8 }}>
            <span className="tiny">الفرع</span>
            <button className={`chip${branch === "all" ? " on" : ""}`} onClick={() => setBranch("all")}>كل الفروع</button>
            {store.seed.branches.map((b) => (
              <button key={b.id} className={`chip${branch === b.id ? " on" : ""}`} onClick={() => setBranch(b.id)}>{b.nameAr}</button>
            ))}
          </div>
          <div className="row" style={{ gap: 8 }}>
            <span className="tiny">الحالة</span>
            <button className={`chip${status === "all" ? " on" : ""}`} onClick={() => setStatus("all")}>الكل</button>
            {statuses.map((s) => (
              <button key={s} className={`chip${status === s ? " on" : ""}`} onClick={() => setStatus(s)}>{store.statusLabel(s)}</button>
            ))}
          </div>
        </div>

        <div className="grid g3">
          <div className="kpi"><div className="t">عدد المواعيد المعروضة</div><div className="v">{list.length}</div></div>
          <div className="kpi"><div className="t">مكتملة</div><div className="v">{list.filter((a) => a.status === "COMPLETED").length}</div></div>
          <div className="kpi"><div className="t">إيراد الزيارات المكتملة</div><div className="v">{revenue.toLocaleString("en-US")} <small>ج.م</small></div></div>
        </div>

        <div className="card">
          <table>
            <thead><tr><th>الكود</th><th>التاريخ</th><th>الوقت</th><th>المريضة</th><th>الطبيب</th><th>الخدمة</th><th>الفرع</th><th>السعر</th><th>الحالة</th><th>إجراءات</th></tr></thead>
            <tbody>
              {list.length === 0 ? <tr><td colSpan={10} className="empty-cell">مفيش مواعيد بالفلتر الحالي.</td></tr> : null}
              {list.map((a) => (
                <tr key={a.id}>
                  <td className="mono">{a.bookingCode}</td>
                  <td className="mono">{toArabicDate(a.appointmentDate)}</td>
                  <td className="mono">{toArabicTime(a.slotTime)}</td>
                  <td><b>{a.patientNameAr}</b></td>
                  <td>{store.doctorName(a.doctorId)}</td>
                  <td>{store.serviceName(a.serviceId)}</td>
                  <td>{store.seed.branches.find((b) => b.id === a.branchId)?.nameAr}</td>
                  <td className="mono">{store.price(a.serviceId)} ج.م</td>
                  <td><span className={`badge ${a.status === "COMPLETED" ? "green" : a.status === "CANCELLED" ? "grey" : "sky"}`}>{store.statusLabel(a.status)}</span></td>
                  <td>
                    <div className="row-actions">
                      <button className="btn sm" onClick={() => setEditing({ id: a.id })}>تعديل</button>
                      <button className="btn sm" disabled={a.status === "CANCELLED"} onClick={() => setCancelFor({ id: a.id, label: `${a.bookingCode} — ${a.patientNameAr}` })}>إلغاء</button>
                      <button className="btn sm danger-outline" onClick={() => setDeleteFor({ id: a.id, label: `${a.bookingCode} — ${a.patientNameAr}` })}>حذف</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <AppointmentDialog open={adding} appointment={null} onClose={() => setAdding(false)} />
      <AppointmentDialog open={!!editing} appointment={editing ? all.find((x) => x.id === editing.id) ?? null : null} onClose={() => setEditing(null)} />

      <Confirm open={!!cancelFor} title="إلغاء الموعد" confirmLabel="ألغِ الموعد"
        message={cancelFor ? <>هيتلغى الموعد <b>{cancelFor.label}</b>. الموعد هيفضل في السجل بحالة «ملغي» والوقت هيفضل محسوب عليه.</> : null}
        onConfirm={() => { if (cancelFor) store.setStatus(cancelFor.id, "CANCELLED"); }}
        onClose={() => setCancelFor(null)} />

      <Confirm open={!!deleteFor} title="حذف الموعد" danger confirmLabel="احذف الموعد"
        message={deleteFor ? <>هيتحذف الموعد <b>{deleteFor.label}</b> نهائياً من الجدول، والوقت هيفضى للحجز. الإجراء بيتسجل في سجل التغييرات.</> : null}
        onConfirm={() => { if (deleteFor) store.deleteAppointment(deleteFor.id); }}
        onClose={() => setDeleteFor(null)} />
    </>
  );
}
