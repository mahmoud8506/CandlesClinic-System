/** Booking days come from the doctor's own schedule — never a fixed window of days. */

export function workingDaySet(workingDays: string | string[] | undefined): Set<number> {
  const raw = Array.isArray(workingDays) ? workingDays : String(workingDays ?? "").split(",");
  return new Set(raw.map((d) => Number(String(d).trim())).filter((n) => !Number.isNaN(n)));
}

/** The next working days for that set, starting from `fromIso`. Empty set = every day. */
export function nextWorkingDays(set: Set<number>, fromIso: string, count = 8): string[] {
  const [y, m, d] = fromIso.split("-").map(Number);
  const out: string[] = [];
  for (let i = 0; out.length < count && i < 120; i++) {
    const dt = new Date(Date.UTC(y, m - 1, d + i));
    if (!set.size || set.has(dt.getUTCDay())) out.push(dt.toISOString().slice(0, 10));
  }
  return out;
}
