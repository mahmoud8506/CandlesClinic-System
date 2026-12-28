import type { DoctorSchedule } from "./types";
import { toHhmm, toMinutes, weekdayOf } from "./time";

export interface Slot {
  slotTime: string;
  available: boolean;
}

/**
 * The slot engine. One implementation for every surface.
 * Returns [] when the doctor does not work that weekday; never offers a slot
 * inside the break or one that is already booked.
 */
export function buildSlots(
  schedule: DoctorSchedule,
  dateIso: string,
  bookedTimes: string[] = [],
): Slot[] {
  if (!schedule.isActive) return [];
  const days = Array.isArray(schedule.workingDays)
    ? schedule.workingDays
    : String(schedule.workingDays).split(",").map((d) => Number(d.trim()));
  if (!days.includes(weekdayOf(dateIso))) return [];

  const step = schedule.slotDurationMinutes;
  const start = toMinutes(schedule.startTime);
  const end = toMinutes(schedule.endTime);
  const breakStart = schedule.breakStart ? toMinutes(schedule.breakStart) : null;
  const breakEnd = schedule.breakEnd ? toMinutes(schedule.breakEnd) : null;
  const booked = new Set(bookedTimes);

  const slots: Slot[] = [];
  for (let t = start; t + step <= end; t += step) {
    const inBreak = breakStart !== null && breakEnd !== null && t >= breakStart && t < breakEnd;
    if (inBreak) continue;
    const time = toHhmm(t);
    slots.push({ slotTime: time, available: !booked.has(time) });
  }
  return slots;
}

export function countSlots(schedule: DoctorSchedule, dateIso: string, bookedTimes: string[] = []) {
  const slots = buildSlots(schedule, dateIso, bookedTimes);
  return { total: slots.length, free: slots.filter((s) => s.available).length };
}
