/**
 * Day / week / month views share this one summariser, so every view agrees on
 * the same day's count. A month cell that says 5 while the week row says 18 is
 * a defect this module exists to prevent.
 */
import type { Appointment, AppointmentStatus } from "./types";
import { toArabicDate, weekdayOf } from "./time";

export type DayMark = "AWAITING_CONFIRMATION" | "TIME_CLASH" | "HOLIDAY" | "CLOSED";

export const MARK_LABEL_AR: Record<DayMark, string> = {
  AWAITING_CONFIRMATION: "بانتظار التأكيد",
  TIME_CLASH: "تعارض في التوقيت",
  HOLIDAY: "إجازة",
  CLOSED: "مغلق",
};

export interface DaySummary {
  date: string;
  /** Every appointment that day, cancelled included, so the total matches the day view. */
  total: number;
  byStatus: Record<AppointmentStatus, number>;
  marks: DayMark[];
  isPast: boolean;
  isToday: boolean;
}

const EMPTY_COUNTS = (): Record<AppointmentStatus, number> => ({
  CONFIRMED: 0, WAITING: 0, IN_PROGRESS: 0, COMPLETED: 0, CANCELLED: 0, NO_SHOW: 0,
});

export interface DayOptions {
  /** Days the clinic closed from the month view's long press. */
  closedDays?: string[];
  /** Days marked as a doctor/clinic holiday from the long press. */
  holidays?: string[];
}

/** Two live appointments for the same doctor at the same time on the same day. */
export function hasTimeClash(appointments: Appointment[]): boolean {
  const seen = new Set<string>();
  for (const a of appointments) {
    if (a.status === "CANCELLED") continue;
    const key = `${a.doctorId}|${a.appointmentDate}|${a.slotTime}`;
    if (seen.has(key)) return true;
    seen.add(key);
  }
  return false;
}

export function summariseDay(
  appointments: Appointment[],
  date: string,
  today: string,
  opts: DayOptions = {},
): DaySummary {
  const mine = appointments.filter((a) => a.appointmentDate === date);
  const byStatus = EMPTY_COUNTS();
  for (const a of mine) byStatus[a.status] += 1;

  const marks: DayMark[] = [];
  if (byStatus.WAITING > 0) marks.push("AWAITING_CONFIRMATION");
  if (hasTimeClash(mine)) marks.push("TIME_CLASH");
  if ((opts.holidays ?? []).includes(date)) marks.push("HOLIDAY");
  if ((opts.closedDays ?? []).includes(date)) marks.push("CLOSED");

  return {
    date,
    total: mine.length,
    byStatus,
    marks,
    isPast: date < today,
    isToday: date === today,
  };
}

export interface RangeSummary {
  days: DaySummary[];
  total: number;
  /** Total visits spread over every day in the view — the figure the band shows. */
  averagePerDay: number;
}

/** "٣" for a whole average, "٠٫٦" when the month's average is under one. */
export function averageLabelAr(value: number): string {
  const digits = ["٠","١","٢","٣","٤","٥","٦","٧","٨","٩"];
  const toAr = (v: string) => v.replace(/[0-9]/g, (d) => digits[Number(d)]);
  if (value >= 1) return toAr(String(Math.round(value)));
  if (value <= 0) return "٠";
  return toAr(value.toFixed(1)).replace(".", "٫");
}

export function summariseRange(
  appointments: Appointment[],
  dates: string[],
  today: string,
  opts: DayOptions = {},
): RangeSummary {
  const days = dates.map((d) => summariseDay(appointments, d, today, opts));
  const total = days.reduce((sum, d) => sum + d.total, 0);
  return { days, total, averagePerDay: days.length ? total / days.length : 0 };
}

/** Six days of the week around `date`, Saturday first, the way the clinic week runs. */
export function weekDates(date: string): string[] {
  const wd = weekdayOf(date);
  const backToSaturday = (wd + 1) % 7;
  const [y, m, d] = date.split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 1, d - backToSaturday));
  const out: string[] = [];
  for (let i = 0; i < 6; i += 1) {
    const day = new Date(start.getTime() + i * 86400000);
    out.push(day.toISOString().slice(0, 10));
  }
  return out;
}

/** Every date in the month that contains `date`, Saturday-first grid rows of 7. */
export function monthDates(date: string): { grid: (string | null)[]; dates: string[] } {
  const [y, m] = date.split("-").map(Number);
  const first = `${y}-${String(m).padStart(2, "0")}-01`;
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (weekdayOf(first) + 1) % 7;
  const grid: (string | null)[] = Array.from({ length: lead }, () => null);
  const dates: string[] = [];
  for (let day = 1; day <= daysInMonth; day += 1) {
    const iso = `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    dates.push(iso);
    grid.push(iso);
  }
  while (grid.length % 7 !== 0) grid.push(null);
  return { grid, dates };
}

export function rangeLabelAr(dates: string[]): string {
  if (!dates.length) return "";
  const first = toArabicDate(dates[0]);
  const last = toArabicDate(dates[dates.length - 1]);
  return `${first} — ${last}`;
}
