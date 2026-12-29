/**
 * When a doctor's day is full, offer the doctors who provide the same service
 * and show the earliest day each one has room. A doctor with no services listed
 * provides every service.
 */
import type { Doctor, Seed } from "./types";
import { buildSlots } from "./slots";

export function doctorProvidesService(seed: Seed, doctorId: string, serviceId: string): boolean {
  const rows = seed.doctorServices.filter((d) => d.doctorId === doctorId);
  if (rows.length === 0) return true;
  return rows.some((r) => r.serviceId === serviceId);
}

export function doctorsForService(seed: Seed, serviceId: string): Doctor[] {
  return seed.doctors.filter((d) => d.isActive && doctorProvidesService(seed, d.id, serviceId));
}

export interface AlternativeOffer {
  doctor: Doctor;
  /** Earliest day with a free slot. */
  date: string;
  slotTime: string;
  freeSlots: number;
}

/** The earliest day each other doctor has room, scanning `horizonDays` ahead. */
export function alternativeDoctors(
  seed: Seed,
  serviceId: string,
  excludeDoctorId: string,
  fromDate: string,
  horizonDays = 30,
): AlternativeOffer[] {
  const out: AlternativeOffer[] = [];
  const [y, m, d] = fromDate.split("-").map(Number);
  for (const doctor of doctorsForService(seed, serviceId)) {
    if (doctor.id === excludeDoctorId) continue;
    const schedule = seed.doctorSchedules.find((s) => s.doctorId === doctor.id && s.isActive);
    if (!schedule) continue;
    for (let i = 0; i < horizonDays; i += 1) {
      const date = new Date(Date.UTC(y, m - 1, d + i)).toISOString().slice(0, 10);
      const booked = seed.appointments
        .filter((a) => a.doctorId === doctor.id && a.appointmentDate === date && a.status !== "CANCELLED")
        .map((a) => a.slotTime);
      const slots = buildSlots(schedule, date, booked);
      const free = slots.filter((s) => s.available);
      if (free.length > 0) {
        out.push({ doctor, date, slotTime: free[0].slotTime, freeSlots: free.length });
        break;
      }
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || b.freeSlots - a.freeSlots);
}
