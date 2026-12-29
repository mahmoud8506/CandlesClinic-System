import type { Appointment, AppointmentStatus, DoctorSchedule } from './types';

const AR_MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];

export const AR_DAYS = [
  'الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت',
];

export const STATUS_LABEL: Record<AppointmentStatus, string> = {
  CONFIRMED: 'مؤكد',
  WAITING: 'في الانتظار',
  IN_PROGRESS: 'دخلت الكشف',
  COMPLETED: 'تم الانتهاء',
  CANCELLED: 'ملغي',
  NO_SHOW: 'لم يحضر',
};

export const STATUS_STYLE: Record<AppointmentStatus, string> = {
  CONFIRMED: 'bg-candles-gold/15 text-candles-goldDark border-candles-gold/40',
  WAITING: 'bg-amber-50 text-amber-700 border-amber-300',
  IN_PROGRESS: 'bg-sky-50 text-sky-700 border-sky-300',
  COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-300',
  CANCELLED: 'bg-neutral-100 text-neutral-500 border-neutral-300',
  NO_SHOW: 'bg-neutral-100 text-neutral-500 border-neutral-300',
};

/** Today's date as YYYY-MM-DD in local time. */
export function todayISO(): string {
  const d = new Date();
  return toISODate(d);
}

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Weekday index of a YYYY-MM-DD string, 0 = Sunday … 6 = Saturday. */
export function weekdayOf(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return `${dt.getUTCFullYear()}-${`${dt.getUTCMonth() + 1}`.padStart(2, '0')}-${`${dt.getUTCDate()}`.padStart(2, '0')}`;
}

export function arabicDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return `${AR_DAYS[weekdayOf(iso)]} ${d} ${AR_MONTHS[m - 1]} ${y}`;
}

export function shortArabicDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return `${d} ${AR_MONTHS[m - 1]}`;
}

/** "14:30" → "٢:٣٠ م" style Arabic meridiem, Western digits. */
export function time12(hhmm: string): string {
  const [hRaw, mRaw] = hhmm.split(':');
  const h = Number(hRaw);
  const m = Number(mRaw ?? 0);
  const suffix = h < 12 ? 'ص' : 'م';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${`${m}`.padStart(2, '0')} ${suffix}`;
}

export function egp(value: number): string {
  return `${Math.round(value).toLocaleString('en-US')} ج.م`;
}

export function minutesLabel(minutes: number): string {
  if (minutes < 60) return `${minutes} دقيقة`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} ساعة و${m} دقيقة` : `${h} ساعة`;
}

export function workingDaysLabel(days: string): string {
  return days
    .split(',')
    .map((d) => Number(d.trim()))
    .filter((n) => n >= 0 && n <= 6)
    .sort((a, b) => a - b)
    .map((d) => AR_DAYS[d])
    .join(' · ');
}

export function scheduleSummary(s: DoctorSchedule): string {
  return `${workingDaysLabel(s.workingDays)} — ${time12(s.startTime)} إلى ${time12(s.endTime)}`;
}

/** wa.me link for a phone number, normalised to international form. */
export function waLink(phone: string, text: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  const intl = digits.startsWith('20')
    ? digits
    : digits.startsWith('0')
      ? `20${digits.slice(1)}`
      : digits;
  return `https://wa.me/${intl}?text=${encodeURIComponent(text)}`;
}

export function telLink(phone: string): string {
  return `tel:${phone.replace(/\s/g, '')}`;
}

export function fillTemplate(
  body: string,
  values: Record<string, string>,
): string {
  return body.replace(/\{(\w+)\}/g, (match, key: string) =>
    values[key] !== undefined ? values[key] : match,
  );
}

export function isUpcoming(a: Appointment, today = todayISO()): boolean {
  return a.appointmentDate >= today && a.status !== 'CANCELLED' && a.status !== 'COMPLETED';
}

export function sortAppointments(a: Appointment[]): Appointment[] {
  return [...a].sort((x, y) =>
    `${x.appointmentDate} ${x.slotTime}`.localeCompare(`${y.appointmentDate} ${y.slotTime}`),
  );
}

export function initials(name: string): string {
  const parts = name.replace(/^د\.\s*/, '').split(' ').filter(Boolean);
  return parts.slice(0, 2).map((p) => p[0]).join('');
}
