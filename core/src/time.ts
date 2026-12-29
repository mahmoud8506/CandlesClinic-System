const AR_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

/** Latin digits to Arabic-Indic: "2026" -> "٢٠٢٦". */
export function toArabicDigits(value: string | number): string {
  return String(value).replace(/[0-9]/g, (d) => AR_DIGITS[Number(d)]);
}

/** A displayed number with Arabic-Indic digits, grouping kept: 2100 -> "٢,١٠٠". */
export function toArabicNumber(value: number): string {
  return toArabicDigits(Math.round(value).toLocaleString("en-US"));
}

/** Arabic 12-hour label for a 24h "HH:MM" string: "13:30" -> "٠١:٣٠ م". */
export function toArabicTime(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h < 12 ? "ص" : "م";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${toArabicDigits(String(hour12).padStart(2, "0"))}:${toArabicDigits(String(m).padStart(2, "0"))} ${suffix}`;
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function toHhmm(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** The real current date on this device, as YYYY-MM-DD. */
export function todayIso(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Weekday of a YYYY-MM-DD date, 0 = Sunday … 6 = Saturday. */
export function weekdayOf(dateIso: string): number {
  const [y, m, d] = dateIso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export const WEEKDAYS_AR = [
  "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت",
];

export const MONTHS_AR = [
  "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر",
];

/** "2026-12-29" -> "الثلاثاء 29 ديسمبر 2026" */
export function toArabicDate(dateIso: string): string {
  const [y, m, d] = dateIso.split("-").map(Number);
  // الأرقام عربية-هندية زي باقي الشاشات: «٢٩ ديسمبر ٢٠٢٦».
  return toArabicDigits(`${WEEKDAYS_AR[weekdayOf(dateIso)]} ${d} ${MONTHS_AR[m - 1]} ${y}`);
}
