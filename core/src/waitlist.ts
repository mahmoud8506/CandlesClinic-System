/**
 * A full day does not refuse the patient: she joins the waiting list and staff
 * move her into a slot the moment one frees up.
 */
import type { Appointment, DoctorSchedule, Seed } from "./types";
import { buildSlots } from "./slots";
import { toArabicTime } from "./time";

export interface WaitlistEntry {
  id: string;
  patientNameAr: string;
  patientPhone: string;
  serviceId: string;
  doctorId: string;
  /** YYYY-MM-DD she wants */
  date: string;
  /** ISO timestamp she was added — the queue is ordered by this unless a manual order is set. */
  addedAt: string;
  status: "WAITING" | "PLACED" | "REMOVED";
  /** ترتيب يدوي: الأصغر أول. الاستقبال بيقدّم ويأخّر بيها من غير ما يغيّر وقت الإضافة. */
  order?: number;
  /** الوقت اللي يناسبها. */
  preferredTime?: "MORNING" | "EVENING";
  /** حالة المتابعة معاها. */
  contactStatus?: "NEW" | "CALLED" | "REPLIED" | "NO_ANSWER";
}

export function waitlistFor(seed: Seed, opts: { date?: string; doctorId?: string } = {}): WaitlistEntry[] {
  const all = ((seed.waitlist ?? []) as WaitlistEntry[]).filter((w) => w.status === "WAITING");
  return all
    .filter((w) => (opts.date ? w.date === opts.date : true))
    .filter((w) => (opts.doctorId ? w.doctorId === opts.doctorId : true))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.addedAt.localeCompare(b.addedAt));
}

/** The first slot the doctor still has free that day, or null when the day is full. */
export function nextFreeSlot(
  schedule: DoctorSchedule | undefined,
  appointments: Appointment[],
  doctorId: string,
  date: string,
): string | null {
  if (!schedule) return null;
  const booked = appointments
    .filter((a) => a.doctorId === doctorId && a.appointmentDate === date && a.status !== "CANCELLED")
    .map((a) => a.slotTime);
  const slot = buildSlots(schedule, date, booked).find((s) => s.available);
  return slot ? slot.slotTime : null;
}

export function waitlistTimeAr(entry: WaitlistEntry): string {
  const d = new Date(entry.addedAt);
  return toArabicTime(`${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`);
}
