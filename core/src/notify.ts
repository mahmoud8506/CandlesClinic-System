import type { Appointment, WhatsAppTemplate } from "./types";
import { toArabicDate, toArabicTime } from "./time";

/** The placeholders the clinic's own WhatsApp templates use. */
export interface TemplateFacts {
  PatientName: string;
  DoctorName: string;
  Date: string;
  Time: string;
  BranchAddress: string;
}

export function fillTemplate(bodyAr: string, facts: Partial<TemplateFacts>): string {
  return bodyAr.replace(/\{(PatientName|DoctorName|Date|Time|BranchAddress)\}/g, (_m, key: keyof TemplateFacts) => facts[key] ?? "");
}

/** The clinic's template by id, or the first one it has. */
export function pickTemplate(templates: WhatsAppTemplate[] | undefined, id: string): WhatsAppTemplate | undefined {
  return templates?.find((t) => t.id === id) ?? templates?.[0];
}

/** A ready message for the patient, built from the template table — never a sentence written in code. */
export function messageFromTemplate(templates: WhatsAppTemplate[] | undefined, id: string, facts: Partial<TemplateFacts>): string {
  const tpl = pickTemplate(templates, id);
  return tpl ? fillTemplate(tpl.bodyAr, facts) : "";
}

export type NoticeKind = "BOOKED" | "CONFIRMED" | "CHANGED" | "CANCELLED" | "DONE";

export interface PatientNotice {
  id: string;
  kind: NoticeKind;
  titleAr: string;
  bodyAr: string;
  at: string;
  appointmentId: string;
}

const KIND_TITLE: Record<NoticeKind, string> = {
  BOOKED: "تم تسجيل حجزك",
  CONFIRMED: "تم تأكيد حجزك",
  CHANGED: "تم تعديل موعدك",
  CANCELLED: "تم إلغاء موعدك",
  DONE: "تمت زيارتك",
};

/**
 * The patient's notices, read from her own bookings: nothing is invented and nothing
 * is stored twice — each notice is the state of one appointment and when it changed.
 */
export function noticesFor(
  appointments: Appointment[],
  patientId: string | undefined,
  serviceName: (id: string) => string,
  doctorName: (id: string) => string,
): PatientNotice[] {
  if (!patientId) return [];
  return appointments
    .filter((a) => a.patientId === patientId)
    .map((a) => {
      const changed = a.updatedAt && a.createdAt && a.updatedAt > a.createdAt;
      const kind: NoticeKind = a.status === "CANCELLED" ? "CANCELLED"
        : a.status === "COMPLETED" ? "DONE"
        : changed ? "CHANGED"
        : a.status === "CONFIRMED" ? "CONFIRMED"
        : "BOOKED";
      return {
        id: `ntc-${a.id}-${kind}`,
        kind,
        titleAr: KIND_TITLE[kind],
        bodyAr: `${serviceName(a.serviceId)} · ${doctorName(a.doctorId)} · ${toArabicDate(a.appointmentDate)} · ${toArabicTime(a.slotTime)}`,
        at: a.updatedAt ?? a.createdAt ?? `${a.appointmentDate}T${a.slotTime}:00Z`,
        appointmentId: a.id,
      };
    })
    .sort((x, y) => String(y.at).localeCompare(String(x.at)));
}
