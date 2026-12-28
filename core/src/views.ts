import type {
  Actor, Appointment, DoctorAppointmentView, QueueAppointmentView, Seed,
} from "./types";
import { toArabicTime } from "./time";
import { findService } from "./pricing";
import { canSeeVisitPrice, visibleAppointments } from "./permissions";

export const STATUS_LABEL_AR: Record<string, string> = {
  CONFIRMED: "مؤكد",
  WAITING: "في الانتظار",
  IN_PROGRESS: "دخلت الكشف",
  COMPLETED: "تم الانتهاء",
  CANCELLED: "ملغي",
};

/** Doctor rows carry no price field at all — the type makes that impossible. */
export function toDoctorView(seed: Seed, appointment: Appointment): DoctorAppointmentView {
  return {
    id: appointment.id,
    bookingCode: appointment.bookingCode,
    timeAr: toArabicTime(appointment.slotTime),
    slotTime: appointment.slotTime,
    patientNameAr: appointment.patientNameAr,
    serviceNameAr: findService(seed, appointment.serviceId).nameAr,
    status: appointment.status,
    statusLabelAr: STATUS_LABEL_AR[appointment.status] ?? appointment.status,
  };
}

/** Secretary rows add the visit price she collects — nothing else. */
export function toQueueView(seed: Seed, appointment: Appointment): QueueAppointmentView {
  const doctor = seed.doctors.find((d) => d.id === appointment.doctorId);
  return {
    ...toDoctorView(seed, appointment),
    doctorNameAr: doctor ? doctor.fullNameAr : "",
    priceEgp: findService(seed, appointment.serviceId).priceEgp,
  };
}

export function doctorDay(seed: Seed, actor: Actor, dateIso: string): DoctorAppointmentView[] {
  return visibleAppointments(actor, seed.appointments)
    .filter((a) => a.appointmentDate === dateIso)
    .sort((a, b) => a.slotTime.localeCompare(b.slotTime))
    .map((a) => toDoctorView(seed, a));
}

export function queueDay(seed: Seed, actor: Actor, dateIso: string): QueueAppointmentView[] {
  if (!canSeeVisitPrice(actor.role)) {
    throw new Error(`${actor.role} cannot see the queue prices`);
  }
  return visibleAppointments(actor, seed.appointments)
    .filter((a) => a.appointmentDate === dateIso)
    .sort((a, b) => a.slotTime.localeCompare(b.slotTime))
    .map((a) => toQueueView(seed, a));
}
