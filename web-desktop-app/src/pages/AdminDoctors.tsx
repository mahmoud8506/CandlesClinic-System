import { Avatar, PhotoPicker } from "../components/Avatar";
import { useState } from "react";
import { useStore } from "../store";
import { Confirm, Field, Modal } from "../components/Modal";
import { Fab } from "../components/Fab";
import { WEEKDAYS_AR, buildSlots, toArabicTime, toArabicDigits, toHhmm, toMinutes } from "../../../core/src";
import type { Role, Seed } from "../../../core/src";
import rulesJson from "../../../shared/rules.json";

const rules0 = rulesJson as { demoDay: string };

const ROLE_AR: Record<string, string> = { ADMIN: "مدير النظام", SECRETARY: "سكرتيرة", DOCTOR: "طبيب" };

/** The dialog shows what the duration gives: visits per day and the slot times themselves. */
function DaySplitPreview({ schedule }: { schedule: Seed["doctorSchedules"][number] }) {
  const day = (Array.isArray(schedule.workingDays) ? schedule.workingDays : String(schedule.workingDays).split(",").map(Number))[0] ?? 0;
  const [y, m] = rules0.demoDay.split("-").map(Number);
  const probe = new Date(Date.UTC(y, m - 1, 1));
  while (probe.getUTCDay() !== day) probe.setUTCDate(probe.getUTCDate() + 1);
  const date = probe.toISOString().slice(0, 10);
  const slots = buildSlots(schedule, date, []);
  const span = toMinutes(schedule.endTime) - toMinutes(schedule.startTime)
    - (schedule.breakStart && schedule.breakEnd ? toMinutes(schedule.breakEnd) - toMinutes(schedule.breakStart) : 0);
  return (
    <div className="card soft" style={{ marginTop: 10 }}>
      <div className="between">
        <div>
          <div className="tiny">ساعات العمل</div>
          <b style={{ fontSize: 12.5 }}>{toArabicTime(schedule.startTime)} — {toArabicTime(schedule.endTime)}</b>
          {schedule.breakStart && schedule.breakEnd
            ? <div className="tiny">راحة {toArabicTime(schedule.breakStart)} — {toArabicTime(schedule.breakEnd)}</div> : null}
        </div>
        <div style={{ textAlign: "left" }}>
          <div className="tiny">الزيارات في اليوم</div>
          <b style={{ fontSize: 19 }}>{toArabicDigits(slots.length)}</b>
          <div className="tiny">{toArabicDigits(Math.round(span / 60))} ساعات عمل ÷ {toArabicDigits(schedule.slotDurationMinutes)} دقيقة</div>
        </div>
      </div>
      <div className="tiny" style={{ marginTop: 8, marginBottom: 6 }}>المواعيد الناتجة</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 5 }}>
        {slots.map((s) => (
          <span key={s.slotTime} style={{ border: "1px solid var(--line)", borderRadius: 9, padding: "5px 4px",
            textAlign: "center", fontSize: 10.5, background: "var(--surface)" }}>{toArabicTime(s.slotTime)}</span>
        ))}
      </div>
      {slots.length ? <div className="tiny" style={{ marginTop: 6 }}>آخر موعد ينتهي {toArabicTime(toHhmm(toMinutes(slots[slots.length - 1].slotTime) + schedule.slotDurationMinutes))}.</div> : null}
    </div>
  );
}

export default function AdminDoctors() {
  const store = useStore();
  const departments = store.seed.departments;
  const branches = store.seed.branches;

  const [addDoctor, setAddDoctor] = useState(false);
  const [editDoctor, setEditDoctor] = useState<string | null>(null);
  const [scheduleFor, setScheduleFor] = useState<string | null>(null);
  const [servicesFor, setServicesFor] = useState<string | null>(null);
  const [delDoctor, setDelDoctor] = useState<{ id: string; name: string } | null>(null);
  const [addStaff, setAddStaff] = useState(false);
  const [chooser, setChooser] = useState(false);
  const [editStaff, setEditStaff] = useState<string | null>(null);
  const [delStaff, setDelStaff] = useState<{ id: string; name: string } | null>(null);
  const [blocked, setBlocked] = useState<string | null>(null);

  const emptyDoctor = { fullNameAr: "", titleAr: "", departmentId: departments[0]?.id ?? "", branchId: branches[0]?.id ?? "", experienceYears: "5", photo: "" };
  const [dform, setDform] = useState(emptyDoctor);
  const emptyStaff = { fullNameAr: "", role: "SECRETARY" as Role, phone: "", branchId: branches[0]?.id ?? "", username: "", password: "" };
  const [resetFor, setResetFor] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [sform, setSform] = useState(emptyStaff);

  const editing = store.seed.doctors.find((d) => d.id === editDoctor) ?? null;
  const editingStaff = store.seed.staff.find((s) => s.id === editStaff) ?? null;
  const schedule = store.seed.doctorSchedules.find((s) => s.doctorId === scheduleFor);
  const schDays = schedule
    ? (Array.isArray(schedule.workingDays) ? schedule.workingDays : String(schedule.workingDays).split(",").map(Number))
    : [];
  const appointmentsOf = (doctorId: string) => store.seed.appointments.filter((a) => a.doctorId === doctorId).length;

  return (
    <>
      <div className="topbar">
        <div><h1>الأطباء والموظفون</h1>
          <div className="sub">{store.seed.doctors.length} أطباء · {store.seed.staff.length} حسابات موظفين</div></div>
        <div className="grow" />

      </div>
      <div className="content">
        <div className="card">
          <b style={{ fontSize: 13 }}>الأطباء</b>
          <div className="svc-list" style={{ marginTop: 8 }}>
            {store.seed.doctors.length === 0 ? <div className="empty-cell">لا يوجد أطباء بعد.</div> : null}
            {store.seed.doctors.map((d) => (
              <div className="svc-row" key={d.id}>
                <Avatar name={d.fullNameAr} photo={d.photoUrl} size={38} />
                <div className="svc-main">
                  <div className="svc-name">{d.fullNameAr}</div>
                  <div className="svc-meta">{d.titleAr} · {departments.find((x) => x.id === d.departmentId)?.nameAr} · {branches.find((b) => b.id === d.branchId)?.nameAr} · {appointmentsOf(d.id)} موعد</div>
                </div>
                <span className={`badge ${d.isActive ? "green" : "grey"}`}>{d.isActive ? "مفعّل" : "موقوف"}</span>
                <div className="row-actions">
                  <button className="btn sm" disabled={!store.canAction("doctors.manage", "edit")} onClick={() => setEditDoctor(d.id)}>تعديل</button>
                  <button className="btn sm" onClick={() => setScheduleFor(d.id)}>الجدول</button>
                  <button className="btn sm" onClick={() => setServicesFor(d.id)}>الخدمات</button>
                  <button className="btn sm" onClick={() => { store.updateDoctor(d.id, { isActive: !d.isActive }); }}>{d.isActive ? "إيقاف" : "تفعيل"}</button>
                  <button className="btn sm danger-outline" disabled={!store.canAction("doctors.manage", "delete")} onClick={() => setDelDoctor({ id: d.id, name: d.fullNameAr })}>حذف</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <b style={{ fontSize: 13 }}>حسابات الموظفين</b>
          <div className="svc-list" style={{ marginTop: 8 }}>
            {store.seed.staff.map((s) => (
              <div className="svc-row" key={s.id}>
                <div className="svc-main">
                  <div className="svc-name">{s.fullNameAr} <span className={`badge ${s.role === "ADMIN" ? "gold" : "sky"}`}>{ROLE_AR[s.role] ?? s.role}</span></div>
                  <div className="svc-meta" dir="auto">{s.username} · {s.phone} · {branches.find((b) => b.id === s.branchId)?.nameAr ?? "كل الفروع"}</div>
                </div>
                <span className={`badge ${s.isActive ? "green" : "grey"}`}>{s.isActive ? "مفعّل" : "موقوف"}</span>
                <div className="row-actions">
                  <button className="btn sm" disabled={!store.canAction("doctors.manage", "edit")} onClick={() => setEditStaff(s.id)}>تعديل</button>
                  <button className="btn sm" onClick={() => { setResetFor(s.id); setNewPassword(""); }}>كلمة المرور</button>
                  <button className="btn sm danger-outline" disabled={!store.canAction("doctors.manage", "delete")} onClick={() => setDelStaff({ id: s.id, name: s.fullNameAr })}>حذف</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* add doctor */}
      <Modal open={addDoctor} title="إضافة طبيب" sub="اسم الطبيب والقسم والفرع"
        onClose={() => setAddDoctor(false)}
        footer={<><button className="btn" onClick={() => setAddDoctor(false)}>إلغاء</button>
          <button className="btn gold" disabled={!dform.fullNameAr.trim()} onClick={() => {
            store.addDoctor({ fullNameAr: dform.fullNameAr.trim(), titleAr: dform.titleAr.trim(), departmentId: dform.departmentId, branchId: dform.branchId, experienceYears: Number(dform.experienceYears) || 0, photoUrl: dform.photo });
            setAddDoctor(false);
          }}>حفظ الطبيب</button></>}>
        <Field label="الاسم"><input value={dform.fullNameAr} onChange={(e) => setDform({ ...dform, fullNameAr: e.target.value })} placeholder="د. سارة منصور" /></Field>
        <Field label="التخصص الظاهر"><input value={dform.titleAr} onChange={(e) => setDform({ ...dform, titleAr: e.target.value })} placeholder="استشاري الجلدية والليزر" /></Field>
        <div className="form-grid">
          <Field label="القسم">
            <select value={dform.departmentId} onChange={(e) => setDform({ ...dform, departmentId: e.target.value })}>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.nameAr}</option>)}
            </select>
          </Field>
          <Field label="الفرع">
            <select value={dform.branchId} onChange={(e) => setDform({ ...dform, branchId: e.target.value })}>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.nameAr}</option>)}
            </select>
          </Field>
        </div>
        <Field label="سنوات الخبرة"><input type="number" min={0} value={dform.experienceYears} onChange={(e) => setDform({ ...dform, experienceYears: e.target.value })} /></Field>
        <Field label="الصورة" hint="من معرض الصور أو بالكاميرا — ولو مفيش صورة بيظهر أول حرف من الاسم">
          <PhotoPicker photo={dform.photo} onChange={(photo) => setDform({ ...dform, photo })} />
        </Field>
      </Modal>

      {/* edit doctor */}
      <Modal open={!!editing} title="تعديل بيانات الطبيب" onClose={() => setEditDoctor(null)}
        footer={<><button className="btn" onClick={() => setEditDoctor(null)}>إلغاء</button>
          <button className="btn gold" onClick={() => setEditDoctor(null)}>تمام</button></>}>
        {editing ? (
          <>
            <Field label="الاسم"><input value={editing.fullNameAr} onChange={(e) => store.updateDoctor(editing.id, { fullNameAr: e.target.value })} /></Field>
            <Field label="التخصص"><input value={editing.titleAr} onChange={(e) => store.updateDoctor(editing.id, { titleAr: e.target.value })} /></Field>
            <div className="form-grid">
              <Field label="القسم">
                <select value={editing.departmentId} onChange={(e) => store.updateDoctor(editing.id, { departmentId: e.target.value })}>
                  {departments.map((d) => <option key={d.id} value={d.id}>{d.nameAr}</option>)}
                </select>
              </Field>
              <Field label="الفرع">
                <select value={editing.branchId} onChange={(e) => store.updateDoctor(editing.id, { branchId: e.target.value })}>
                  {branches.map((b) => <option key={b.id} value={b.id}>{b.nameAr}</option>)}
                </select>
              </Field>
            </div>
            <Field label="سنوات الخبرة"><input type="number" value={editing.experienceYears ?? 0} onChange={(e) => store.updateDoctor(editing.id, { experienceYears: Number(e.target.value) })} /></Field>
            <Field label="الصورة" hint="من معرض الصور أو بالكاميرا — ولو مفيش صورة بيظهر أول حرف من الاسم">
              <PhotoPicker photo={editing.photoUrl} onChange={(photo) => store.updateDoctor(editing.id, { photoUrl: photo })} />
            </Field>
          </>
        ) : null}
      </Modal>

      {/* schedule */}
      <Modal open={!!scheduleFor} title="جدول الطبيب" sub="أيام العمل والمواعيد" onClose={() => setScheduleFor(null)}
        footer={<button className="btn gold" onClick={() => setScheduleFor(null)}>تمام</button>}>
        {scheduleFor ? (
          <>
            <div>
              <div className="fld-label" style={{ marginBottom: 6 }}>أيام العمل</div>
              <div className="row wrap" style={{ gap: 6 }}>
                {WEEKDAYS_AR.map((d, i) => (
                  <button key={d} className={`daychip${schDays.includes(i) ? " on" : ""}`}
                    onClick={() => {
                      const next = schDays.includes(i) ? schDays.filter((x) => x !== i) : [...schDays, i].sort();
                      store.upsertSchedule(scheduleFor, { workingDays: next.join(",") });
                    }}>{d}</button>
                ))}
              </div>
            </div>
            <div className="form-grid">
              <Field label="من"><input type="time" value={schedule?.startTime ?? "12:00"} onChange={(e) => store.upsertSchedule(scheduleFor, { startTime: e.target.value })} /></Field>
              <Field label="إلى"><input type="time" value={schedule?.endTime ?? "20:00"} onChange={(e) => store.upsertSchedule(scheduleFor, { endTime: e.target.value })} /></Field>
              <Field label="بداية الراحة"><input type="time" value={schedule?.breakStart ?? "16:00"} onChange={(e) => store.upsertSchedule(scheduleFor, { breakStart: e.target.value })} /></Field>
              <Field label="نهاية الراحة"><input type="time" value={schedule?.breakEnd ?? "17:00"} onChange={(e) => store.upsertSchedule(scheduleFor, { breakEnd: e.target.value })} /></Field>
            </div>
            <Field label="مدة الزيارة (دقيقة)" hint="العدد والمواعيد بيتحسبوا من المدة وساعات العمل">
              <input type="number" min={5} step={5} value={schedule?.slotDurationMinutes ?? 30}
                onChange={(e) => store.upsertSchedule(scheduleFor, { slotDurationMinutes: Math.max(5, Number(e.target.value)) })} />
            </Field>
            {schedule ? <DaySplitPreview schedule={schedule} /> : null}
          </>
        ) : null}
      </Modal>

      {/* doctor services */}
      <Modal open={!!servicesFor} title="خدمات الطبيب" sub="اللي بيقدر يقدمه في العيادة" onClose={() => setServicesFor(null)}
        footer={<button className="btn gold" onClick={() => setServicesFor(null)}>تمام</button>}>
        {servicesFor ? (
          <div style={{ display: "grid", gap: 6 }}>
            {store.seed.services.map((s) => {
              const on = store.doctorServicesFor(servicesFor).includes(s.id);
              return (
                <label key={s.id} className="between" style={{ padding: "7px 9px", border: "1px solid rgba(197,160,89,.18)", borderRadius: 12 }}>
                  <span style={{ fontSize: 12.5 }}>{s.nameAr}</span>
                  <input type="checkbox" checked={on} onChange={(e) => {
                    const current = store.doctorServicesFor(servicesFor);
                    store.setDoctorServices(servicesFor, e.target.checked ? [...current, s.id] : current.filter((x) => x !== s.id));
                  }} />
                </label>
              );
            })}
          </div>
        ) : null}
      </Modal>

      {/* add staff */}
      <Modal open={addStaff} title="إضافة موظف" sub="الاسم والدور والموبايل"
        onClose={() => setAddStaff(false)}
        footer={<><button className="btn" onClick={() => setAddStaff(false)}>إلغاء</button>
          <button className="btn gold" disabled={!sform.fullNameAr.trim() || !sform.phone.trim() || !sform.username.trim() || sform.password.length < 8} onClick={() => {
            const made = store.addStaff({ ...sform, fullNameAr: sform.fullNameAr.trim(), username: sform.username.trim() });
            if (!made) return;
            setAddStaff(false);
          }}>حفظ الموظف</button></>}>
        <Field label="الاسم"><input value={sform.fullNameAr} onChange={(e) => setSform({ ...sform, fullNameAr: e.target.value })} /></Field>
        <div className="form-grid">
          <Field label="الدور">
            <select value={sform.role} onChange={(e) => setSform({ ...sform, role: e.target.value as Role })}>
              <option value="SECRETARY">سكرتيرة</option>
              <option value="DOCTOR">طبيب</option>
              <option value="ADMIN">مدير نظام</option>
            </select>
          </Field>
          <Field label="الموبايل"><input dir="ltr" value={sform.phone} onChange={(e) => setSform({ ...sform, phone: e.target.value })} placeholder="01000000000" /></Field>
        </div>
        <Field label="الفرع">
          <select value={sform.branchId} onChange={(e) => setSform({ ...sform, branchId: e.target.value })}>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.nameAr}</option>)}
          </select>
        </Field>
        <div className="form-grid">
          <Field label="اسم المستخدم"><input dir="ltr" value={sform.username} onChange={(e) => setSform({ ...sform, username: e.target.value })} placeholder="amira" /></Field>
          <Field label="كلمة المرور" hint="8 حروف على الأقل"><input dir="ltr" type="text" value={sform.password} onChange={(e) => setSform({ ...sform, password: e.target.value })} placeholder="Candles@2026" /></Field>
        </div>
      </Modal>

      <Modal open={!!resetFor} title="إعادة تعيين كلمة المرور" sub="اكتب كلمة مرور جديدة للموظف" onClose={() => setResetFor(null)}
        footer={<><button className="btn" onClick={() => setResetFor(null)}>إلغاء</button>
          <button className="btn gold" disabled={newPassword.length < 8} onClick={() => { if (resetFor) store.setStaffPassword(resetFor, newPassword); setResetFor(null); }}>حفظ</button></>}>
        <Field label="كلمة المرور الجديدة" hint="8 حروف على الأقل — بتتحفظ مشفّرة"><input dir="ltr" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></Field>
      </Modal>

      {/* edit staff */}
      <Modal open={!!editingStaff} title="تعديل الموظف" onClose={() => setEditStaff(null)}
        footer={<button className="btn gold" onClick={() => setEditStaff(null)}>تمام</button>}>
        {editingStaff ? (
          <>
            <Field label="الاسم"><input value={editingStaff.fullNameAr} onChange={(e) => store.updateStaff(editingStaff.id, { fullNameAr: e.target.value })} /></Field>
            <Field label="الموبايل"><input dir="ltr" value={editingStaff.phone} onChange={(e) => store.updateStaff(editingStaff.id, { phone: e.target.value })} /></Field>
            <Field label="الحالة">
              <select value={editingStaff.isActive ? "1" : "0"} onChange={(e) => store.updateStaff(editingStaff.id, { isActive: e.target.value === "1" })}>
                <option value="1">مفعّل</option>
                <option value="0">موقوف</option>
              </select>
            </Field>
          </>
        ) : null}
      </Modal>

      <Confirm open={!!delDoctor} title="حذف الطبيب" danger confirmLabel="احذف الطبيب"
        message={delDoctor ? (
          <>سيتم حذف <b>{delDoctor.name}</b>. عنده <b>{appointmentsOf(delDoctor.id)}</b> حجز.
            {appointmentsOf(delDoctor.id) > 0 ? " الحذف سيتوقف — أوقفه عن الاستقبال بدل الحذف." : " لا توجد حجوزات، فالحذف نهائي."}</>
        ) : null}
        onConfirm={() => {
          if (!delDoctor) return;
          const r = store.deleteDoctor(delDoctor.id);
          if (!r.ok) setBlocked(r.reason ?? "لا يمكن الحذف");
        }}
        onClose={() => setDelDoctor(null)} />

      <Confirm open={!!delStaff} title="حذف الموظف" danger confirmLabel="احذف الحساب"
        message={delStaff ? <>سيتم حذف حساب <b>{delStaff.name}</b> نهائياً. حساب مدير النظام بيتعطّل ولا يُحذف.</> : null}
        onConfirm={() => {
          if (!delStaff) return;
          const r = store.deleteStaff(delStaff.id);
          if (!r.ok) setBlocked(r.reason ?? "لا يمكن الحذف");
        }}
        onClose={() => setDelStaff(null)} />

      <Modal open={!!blocked} title="الحذف اتوقف" onClose={() => setBlocked(null)}
        footer={<button className="btn gold" onClick={() => setBlocked(null)}>تمام</button>}>
        <div className="confirm-body">{blocked}</div>
      </Modal>
      <Fab label="إضافة" onClick={() => setChooser(true)} />
      <Modal open={chooser} title="إضافة إيه؟" sub="طبيب جديد أو حساب موظف" onClose={() => setChooser(false)}>
        <div className="grid g2">
          <button className="btn" style={{ height: 64, fontSize: 13 }} onClick={() => { setChooser(false); setDform(emptyDoctor); setAddDoctor(true); }}>طبيب</button>
          <button className="btn" style={{ height: 64, fontSize: 13 }} onClick={() => { setChooser(false); setSform(emptyStaff); setAddStaff(true); }}>موظف</button>
        </div>
      </Modal>

    </>
  );
}
