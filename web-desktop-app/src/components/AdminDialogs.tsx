import { useEffect, useState } from "react";
import { useStore } from "../store";
import { Confirm, Field, Modal } from "./Modal";

type Service = ReturnType<typeof useStore>["seed"]["services"][number];
type Department = ReturnType<typeof useStore>["seed"]["departments"][number];
type Branch = ReturnType<typeof useStore>["seed"]["branches"][number];

/**
 * The service dialogs live here so the services page and a department's own page
 * add, edit and delete a service in exactly the same way.
 */
export function AddServiceDialog({ open, departmentId, onClose }: {
  open: boolean; departmentId?: string; onClose: () => void;
}) {
  const store = useStore();
  const departments = [...store.seed.departments].sort((a, b) => a.sortOrder - b.sortOrder);
  const [form, setForm] = useState({ nameAr: "", priceEgp: "", durationMinutes: "30", departmentId: departmentId ?? departments[0]?.id ?? "" });

  useEffect(() => {
    if (open) setForm({ nameAr: "", priceEgp: "", durationMinutes: "30", departmentId: departmentId ?? departments[0]?.id ?? "" });
  }, [open, departmentId]);

  const submit = () => {
    const price = Number(form.priceEgp);
    const duration = Number(form.durationMinutes);
    if (!form.nameAr.trim() || !price || !duration || !form.departmentId) return;
    store.addService({ nameAr: form.nameAr.trim(), priceEgp: price, durationMinutes: duration, departmentId: form.departmentId });
    onClose();
  };

  return (
    <Modal open={open} title="إضافة خدمة" sub="السعر والمدة بيظهروا في شاشة الحجز" onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>إلغاء</button>
        <button className="btn gold" disabled={!form.nameAr.trim() || !form.priceEgp} onClick={submit}>حفظ الخدمة</button></>}>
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
  );
}

export function EditServiceDialog({ service, onClose }: { service: Service | null; onClose: () => void }) {
  const store = useStore();
  const departments = [...store.seed.departments].sort((a, b) => a.sortOrder - b.sortOrder);
  const [form, setForm] = useState({ nameAr: "", priceEgp: 0, durationMinutes: 30, departmentId: "" });

  useEffect(() => {
    if (service) setForm({ nameAr: service.nameAr, priceEgp: service.priceEgp, durationMinutes: service.durationMinutes, departmentId: service.departmentId });
  }, [service]);

  const save = () => {
    if (!service) return;
    store.updateService(service.id, { nameAr: form.nameAr, priceEgp: Number(form.priceEgp), durationMinutes: Number(form.durationMinutes) });
    if (form.departmentId !== service.departmentId) {
      store.moveService(service.id, form.departmentId);
      store.notify("تم نقل الخدمة للقسم الجديد");
    }
    onClose();
  };

  return (
    <Modal open={!!service} title="تعديل الخدمة" onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>إلغاء</button>
        <button className="btn gold" onClick={save}>حفظ</button></>}>
      {service ? (
        <>
          <Field label="اسم الخدمة"><input value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} /></Field>
          <div className="form-grid">
            <Field label="السعر (ج.م)"><input type="number" value={form.priceEgp} onChange={(e) => setForm({ ...form, priceEgp: Number(e.target.value) })} /></Field>
            <Field label="المدة (دقيقة)"><input type="number" step={5} value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })} /></Field>
          </div>
          <Field label="القسم">
            <select value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.nameAr}</option>)}
            </select>
          </Field>
        </>
      ) : null}
    </Modal>
  );
}

export function DeleteServiceDialog({ service, onClose }: { service: { id: string; nameAr: string } | null; onClose: () => void }) {
  const store = useStore();
  const [blocked, setBlocked] = useState<string | null>(null);
  const usedBy = service ? store.seed.appointments.filter((a) => a.serviceId === service.id).length : 0;

  return (
    <>
      <Confirm open={!!service} title="حذف الخدمة" danger confirmLabel="احذف الخدمة"
        message={service ? (
          <>سيتم حذف <b>{service.nameAr}</b>. عليها <b>{usedBy}</b> حجز.
            {usedBy > 0 ? " الحذف سيتوقف لأن الحجوزات دي هتفضل معلّقة." : " لا توجد حجوزات عليها، فالحذف نهائي."}</>
        ) : null}
        onConfirm={() => {
          if (!service) return;
          const res = store.deleteService(service.id);
          if (!res.ok) setBlocked(res.reason ?? "لا يمكن الحذف");
        }}
        onClose={onClose} />
      <Modal open={!!blocked} title="الحذف اتوقف" onClose={() => setBlocked(null)}
        footer={<button className="btn gold" onClick={() => setBlocked(null)}>تمام</button>}>
        <div className="confirm-body">{blocked}</div>
      </Modal>
    </>
  );
}

export function DepartmentDialog({ department, onClose }: { department: Department | null; onClose: () => void }) {
  const store = useStore();
  const [form, setForm] = useState({ nameAr: "", descriptionAr: "" });

  useEffect(() => {
    if (department) setForm({ nameAr: department.nameAr, descriptionAr: department.descriptionAr });
  }, [department]);

  return (
    <Modal open={!!department} title="تعديل القسم" onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>إلغاء</button>
        <button className="btn gold" onClick={() => {
          if (!department) return;
          store.updateDepartment(department.id, { nameAr: form.nameAr, descriptionAr: form.descriptionAr });
          onClose();
        }}>حفظ</button></>}>
      {department ? (
        <>
          <Field label="اسم القسم"><input value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} /></Field>
          <Field label="وصف قصير"><textarea rows={3} value={form.descriptionAr} onChange={(e) => setForm({ ...form, descriptionAr: e.target.value })} /></Field>
        </>
      ) : null}
    </Modal>
  );
}

export function BranchDialog({ open, branch, onClose }: {
  open: boolean; branch: Branch | null; onClose: () => void;
}) {
  const store = useStore();
  const [form, setForm] = useState({ nameAr: "", addressAr: "", phone: "", workingHoursAr: "" });

  useEffect(() => {
    if (!open) return;
    setForm({
      nameAr: branch?.nameAr ?? "", addressAr: branch?.addressAr ?? "",
      phone: branch?.phone ?? "", workingHoursAr: branch?.workingHoursAr ?? "",
    });
  }, [open, branch]);

  const save = () => {
    if (!form.nameAr.trim()) return;
    if (branch) store.updateBranch(branch.id, form);
    else store.addBranch(form);
    onClose();
  };

  return (
    <Modal open={open} title={branch ? "تعديل الفرع" : "إضافة فرع"} sub="الفرع بيظهر في الحجز وفي شاشة مواعيد اليوم"
      onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>إلغاء</button>
        <button className="btn gold" disabled={!form.nameAr.trim()} onClick={save}>حفظ الفرع</button></>}>
      <Field label="اسم الفرع"><input value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} placeholder="مثال: فرع طنطا" /></Field>
      <Field label="العنوان"><input value={form.addressAr} onChange={(e) => setForm({ ...form, addressAr: e.target.value })} placeholder="الشارع والمدينة" /></Field>
      <div className="form-grid">
        <Field label="الهاتف"><input dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+2050..." /></Field>
        <Field label="مواعيد العمل"><input value={form.workingHoursAr} onChange={(e) => setForm({ ...form, workingHoursAr: e.target.value })} placeholder="السبت - الخميس: 10 ص - 10 م" /></Field>
      </div>
    </Modal>
  );
}

type AppointmentRow = ReturnType<typeof useStore>["seed"]["appointments"][number];

/** Add a booking at the desk, or move an existing one to another day, slot, doctor or service. */
export function AppointmentDialog({ open, appointment, onClose }: {
  open: boolean; appointment: AppointmentRow | null; onClose: () => void;
}) {
  const store = useStore();
  const departments = [...store.seed.departments].sort((a, b) => a.sortOrder - b.sortOrder);
  const [form, setForm] = useState({
    patientNameAr: "", patientPhone: "", departmentId: "", serviceId: "", doctorId: "",
    date: store.rules.demoDay, slotTime: "", status: "CONFIRMED",
  });

  useEffect(() => {
    if (!open) return;
    if (appointment) {
      const svc = store.seed.services.find((s) => s.id === appointment.serviceId);
      setForm({
        patientNameAr: appointment.patientNameAr, patientPhone: appointment.patientPhone,
        departmentId: svc?.departmentId ?? departments[0]?.id ?? "",
        serviceId: appointment.serviceId, doctorId: appointment.doctorId,
        date: appointment.appointmentDate, slotTime: appointment.slotTime, status: appointment.status,
      });
    } else {
      const dept = departments[0];
      const svc = store.seed.services.find((s) => s.departmentId === dept?.id);
      const doc = store.seed.doctors.find((d) => store.seed.doctorServices.some((ds) => ds.doctorId === d.id && ds.serviceId === svc?.id))
        ?? store.seed.doctors[0];
      setForm({
        patientNameAr: "", patientPhone: "", departmentId: dept?.id ?? "",
        serviceId: svc?.id ?? "", doctorId: doc?.id ?? "",
        date: store.rules.demoDay, slotTime: "", status: "CONFIRMED",
      });
    }
  }, [open, appointment]);

  const services = store.seed.services.filter((s) => s.departmentId === form.departmentId);
  const doctors = store.seed.doctors.filter((d) => store.seed.doctorServices.some((ds) => ds.doctorId === d.id && ds.serviceId === form.serviceId));
  const doctorsList = doctors.length ? doctors : store.seed.doctors;
  const slots = form.doctorId && form.date ? store.slotsFor(form.doctorId, form.date) : [];
  // A doctor who does not work that day leaves the slot list empty: say so instead of
  // leaving a disabled save button with no explanation, and offer the next day she works.
  const nextOpenDay = (() => {
    if (!form.doctorId || slots.some((s) => s.available)) return null;
    const [y, m, d] = form.date.split("-").map(Number);
    for (let i = 1; i <= 14; i += 1) {
      const date = new Date(Date.UTC(y, m - 1, d + i)).toISOString().slice(0, 10);
      if (store.slotsFor(form.doctorId, date).some((s) => s.available)) return date;
    }
    return null;
  })();
  /* الأوقات المحجوزة ما تتعرضش في القائمة — بدل ما يختارها الاستقبال ويطلع له خطأ بعد الحفظ. */
  const slotOptions = slots.filter((s) => s.available || s.slotTime === form.slotTime).map((s) => s.slotTime);
  if (form.slotTime && !slotOptions.includes(form.slotTime)) slotOptions.unshift(form.slotTime);
  const price = form.serviceId ? store.price(form.serviceId) : 0;

  const save = () => {
    if (!form.patientNameAr.trim() || !form.serviceId || !form.doctorId || !form.slotTime) return;
    if (appointment) {
      const res = store.updateAppointment(appointment.id, {
        serviceId: form.serviceId, doctorId: form.doctorId, appointmentDate: form.date,
        slotTime: form.slotTime, status: form.status as AppointmentRow["status"],
        durationMinutes: store.seed.services.find((s) => s.id === form.serviceId)?.durationMinutes ?? appointment.durationMinutes,
      });
      if (!res.ok) return;
    } else {
      const made = store.bookByStaff({
        serviceId: form.serviceId, doctorId: form.doctorId, date: form.date, slotTime: form.slotTime,
        patientNameAr: form.patientNameAr.trim(), patientPhone: form.patientPhone.trim(),
      });
      if (!made) return;
    }
    onClose();
  };

  return (
    <Modal open={open} title={appointment ? "تعديل الموعد" : "موعد جديد"} sub="الحجز من الاستقبال بيتسجل بالاسم وبيظهر في مواعيد اليوم"
      onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>إلغاء</button>
        <button className="btn gold" disabled={!form.patientNameAr.trim() || !form.serviceId || !form.doctorId || !form.slotTime} onClick={save}>
          {appointment ? "حفظ الموعد" : "احجز الموعد"}
        </button></>}>
      <Field label="الاسم بالكامل"><input value={form.patientNameAr} onChange={(e) => setForm({ ...form, patientNameAr: e.target.value })} placeholder="مثال: سارة محمد" /></Field>
      <Field label="الهاتف"><input dir="ltr" value={form.patientPhone} onChange={(e) => setForm({ ...form, patientPhone: e.target.value })} placeholder="+2010..." /></Field>
      <Field label="القسم">
        <select value={form.departmentId} onChange={(e) => {
          const deptId = e.target.value;
          const svc = store.seed.services.find((s) => s.departmentId === deptId);
          setForm({ ...form, departmentId: deptId, serviceId: svc?.id ?? "", slotTime: "" });
        }}>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.nameAr}</option>)}
        </select>
      </Field>
      <Field label="الخدمة">
        <select value={form.serviceId} onChange={(e) => setForm({ ...form, serviceId: e.target.value, slotTime: "" })}>
          {services.map((s) => <option key={s.id} value={s.id}>{s.nameAr} — {s.priceEgp} ج.م</option>)}
        </select>
      </Field>
      <Field label="الطبيب">
        <select value={form.doctorId} onChange={(e) => setForm({ ...form, doctorId: e.target.value, slotTime: "" })}>
          {doctorsList.map((d) => <option key={d.id} value={d.id}>{d.fullNameAr}</option>)}
        </select>
      </Field>
      <div className="form-grid">
        <Field label="التاريخ"><input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value, slotTime: "" })} /></Field>
        <Field label="الوقت">
          <select value={form.slotTime} onChange={(e) => setForm({ ...form, slotTime: e.target.value })}>
            <option value="">اختار وقت</option>
            {slotOptions.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </Field>
      </div>
      {form.doctorId && slots.length === 0 ? (
        <div className="tiny" style={{ marginTop: 6 }}>
          الطبيبة لا تعمل في هذا اليوم.
          {nextOpenDay ? (
            <button type="button" className="btn sm" style={{ marginInlineStart: 8 }}
              onClick={() => setForm({ ...form, date: nextOpenDay, slotTime: "" })}>
              أقرب يوم فيه مواعيد: {nextOpenDay}
            </button>
          ) : <span> ولا توجد مواعيد متاحة في الأسبوعين القادمين.</span>}
        </div>
      ) : null}
      {appointment ? (
        <Field label="الحالة">
          <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            {["CONFIRMED", "WAITING", "IN_PROGRESS", "COMPLETED", "CANCELLED", "NO_SHOW"].map((s) => (
              <option key={s} value={s}>{store.statusLabel(s as AppointmentRow["status"])}</option>
            ))}
          </select>
        </Field>
      ) : null}
      <div className="tiny">السعر: {price} ج.م · المدة: {store.seed.services.find((s) => s.id === form.serviceId)?.durationMinutes ?? 0} دقيقة</div>
    </Modal>
  );
}
