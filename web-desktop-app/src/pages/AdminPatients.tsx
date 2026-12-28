import { useState } from "react";
import { useStore } from "../store";
import { Confirm, Field, Modal } from "../components/Modal";
import { toArabicDate, toArabicTime } from "../../../core/src";

export default function AdminPatients() {
  const store = useStore();
  const [pwdFor, setPwdFor] = useState<{ id: string; name: string } | null>(null);
  const [pwd, setPwd] = useState("");
  const patients = store.seed.patients;
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [fileFor, setFileFor] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<{ id: string; name: string } | null>(null);
  const [blocked, setBlocked] = useState<string | null>(null);
  const [form, setForm] = useState({ fullNameAr: "", phone: "", age: "" });

  const editingPatient = patients.find((p) => p.id === editing) ?? null;
  const filePatient = patients.find((p) => p.id === fileFor) ?? null;
  const appointmentsOf = (id: string) => store.seed.appointments.filter((a) => a.patientId === id);

  return (
    <>
      <div className="topbar">
        <div><h1>المرضى</h1>
          <div className="sub">{patients.length} مريضة مسجّلة · {store.seed.appointments.filter((a) => a.patientId).length} حجز مرتبط بحساب</div></div>
        <div className="grow" />
        <button className="btn gold" onClick={() => { setForm({ fullNameAr: "", phone: "", age: "" }); setAdding(true); }}>+ إضافة مريضة</button>
      </div>
      <div className="content">
        <div className="card">
          <table>
            <thead><tr><th>الاسم</th><th>الموبايل</th><th>السن</th><th>الحجوزات</th><th>آخر زيارة</th><th>إجراءات</th></tr></thead>
            <tbody>
              {patients.length === 0 ? <tr><td colSpan={6} className="empty-cell">مفيش مرضى مسجّلين بعد.</td></tr> : null}
              {patients.map((p) => {
                const rows = appointmentsOf(p.id).sort((a, b) => b.appointmentDate.localeCompare(a.appointmentDate));
                return (
                  <tr key={p.id}>
                    <td><b>{p.fullNameAr}</b></td>
                    <td className="mono" dir="ltr">{p.phone}</td>
                    <td className="mono">{p.age ?? "—"}</td>
                    <td className="mono">{rows.length}</td>
                    <td className="tiny">{rows[0] ? toArabicDate(rows[0].appointmentDate) : "—"}</td>
                    <td>
                      <div className="row-actions">
                        <button className="btn sm" onClick={() => setFileFor(p.id)}>ملف المريضة</button>
                        <button className="btn sm" onClick={() => { setPwd(""); setPwdFor({ id: p.id, name: p.fullNameAr }); }}>حساب الدخول</button>
                        <button className="btn sm" onClick={() => setEditing(p.id)}>تعديل</button>
                        <button className="btn sm danger-outline" onClick={() => setToDelete({ id: p.id, name: p.fullNameAr })}>حذف</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="note">المريضة اللي عليها حجوزات مش بتتحذف — عشان تاريخها يفضل موجود.</p>
      </div>

      <Modal open={adding} title="إضافة مريضة" onClose={() => setAdding(false)}
        footer={<><button className="btn" onClick={() => setAdding(false)}>إلغاء</button>
          <button className="btn gold" disabled={!form.fullNameAr.trim() || !form.phone.trim()} onClick={() => {
            store.addPatient({ fullNameAr: form.fullNameAr.trim(), phone: form.phone.trim() });
            setAdding(false);
          }}>حفظ</button></>}>
        <Field label="الاسم"><input value={form.fullNameAr} onChange={(e) => setForm({ ...form, fullNameAr: e.target.value })} /></Field>
        <div className="form-grid">
          <Field label="الموبايل"><input dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="01000000000" /></Field>
          <Field label="السن"><input type="number" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} /></Field>
        </div>
      </Modal>

      <Modal open={!!editingPatient} title="تعديل بيانات المريضة" onClose={() => setEditing(null)}
        footer={<button className="btn gold" onClick={() => setEditing(null)}>تمام</button>}>
        {editingPatient ? (
          <>
            <Field label="الاسم"><input value={editingPatient.fullNameAr} onChange={(e) => store.updatePatient(editingPatient.id, { fullNameAr: e.target.value })} /></Field>
            <Field label="الموبايل"><input dir="ltr" value={editingPatient.phone} onChange={(e) => store.updatePatient(editingPatient.id, { phone: e.target.value })} /></Field>
            <Field label="السن"><input type="number" value={editingPatient.age ?? ""} onChange={(e) => store.updatePatient(editingPatient.id, { age: Number(e.target.value) })} /></Field>
          </>
        ) : null}
      </Modal>

      <Modal open={!!filePatient} wide title="ملف المريضة" sub={filePatient?.fullNameAr} onClose={() => setFileFor(null)}
        footer={<button className="btn gold" onClick={() => setFileFor(null)}>تمام</button>}>
        {filePatient ? (
          <>
            <div className="grid g3">
              <div className="kpi"><div className="t">الحجوزات</div><div className="v">{appointmentsOf(filePatient.id).length}</div></div>
              <div className="kpi"><div className="t">الموبايل</div><div className="v mono" style={{ fontSize: 15 }} dir="ltr">{filePatient.phone}</div></div>
              <div className="kpi"><div className="t">السن</div><div className="v">{filePatient.age ?? "—"}</div></div>
            </div>
            <table>
              <thead><tr><th>الكود</th><th>التاريخ</th><th>الوقت</th><th>الطبيب</th><th>الخدمة</th><th>الحالة</th></tr></thead>
              <tbody>
                {appointmentsOf(filePatient.id).map((a) => (
                  <tr key={a.id}>
                    <td className="mono">{a.bookingCode}</td>
                    <td className="mono">{toArabicDate(a.appointmentDate)}</td>
                    <td className="mono">{toArabicTime(a.slotTime)}</td>
                    <td>{store.doctorName(a.doctorId)}</td>
                    <td>{store.serviceName(a.serviceId)}</td>
                    <td><span className={`badge ${a.status === "COMPLETED" ? "green" : "sky"}`}>{store.statusLabel(a.status)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        ) : null}
      </Modal>

      <Confirm open={!!toDelete} title="حذف المريضة" danger confirmLabel="احذف المريضة"
        message={toDelete ? (
          <>سيتم حذف <b>{toDelete.name}</b>. عندها <b>{appointmentsOf(toDelete.id).length}</b> حجز.
            {appointmentsOf(toDelete.id).length > 0 ? " الحذف سيتوقف — تاريخها لازم يفضل." : " لا توجد حجوزات، فالحذف نهائي."}</>
        ) : null}
        onConfirm={() => {
          if (!toDelete) return;
          const r = store.deletePatient(toDelete.id);
          if (!r.ok) setBlocked(r.reason ?? "لا يمكن الحذف");
        }}
        onClose={() => setToDelete(null)} />

      <Modal open={!!blocked} title="الحذف اتوقف" onClose={() => setBlocked(null)}
        footer={<button className="btn gold" onClick={() => setBlocked(null)}>تمام</button>}>
        <div className="confirm-body">{blocked}</div>
      </Modal>

      <Modal open={!!pwdFor} title="حساب دخول المريضة" sub="بتدخل برقم الموبايل وكلمة المرور دي"
        onClose={() => setPwdFor(null)}
        footer={<><button className="btn" onClick={() => setPwdFor(null)}>إلغاء</button>
          <button className="btn gold" disabled={pwd.trim().length < 6} onClick={() => {
            if (!pwdFor) return;
            store.setPatientPassword(pwdFor.id, pwd.trim());
            setPwdFor(null);
          }}>حفظ كلمة المرور</button></>}>
        <div className="confirm-body">
          <b>{pwdFor?.name}</b>
          <div className="tiny" style={{ marginTop: 6 }}>
            اسم المستخدم هو رقم موبايلها — من غير حساب، زي أي حساب موظف.
          </div>
        </div>
        <Field label="كلمة المرور الجديدة" hint="٦ حروف على الأقل">
          <input value={pwd} onChange={(e) => setPwd(e.target.value)} placeholder="كلمة المرور" />
        </Field>
      </Modal>

    </>
  );
}
