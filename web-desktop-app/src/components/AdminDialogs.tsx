import { useEffect, useState } from "react";
import { useStore } from "../store";
import { Confirm, Field, Modal } from "./Modal";

type Service = ReturnType<typeof useStore>["seed"]["services"][number];
type Department = ReturnType<typeof useStore>["seed"]["departments"][number];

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
    <Modal open={open} title="إضافة خدمة" sub="السعر والمدة بيظهروا للمريضة في الحجز" onClose={onClose}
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
          <>هتحذف <b>{service.nameAr}</b>. عليها <b>{usedBy}</b> حجز.
            {usedBy > 0 ? " الحذف هيتوقف لأن الحجوزات دي هتفضل معلّقة." : " مفيش حجوزات عليها، فالحذف نهائي."}</>
        ) : null}
        onConfirm={() => {
          if (!service) return;
          const res = store.deleteService(service.id);
          if (!res.ok) setBlocked(res.reason ?? "مش هينفع الحذف");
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
