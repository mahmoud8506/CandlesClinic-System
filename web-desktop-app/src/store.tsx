import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { CapabilityRights, ActionRight, PurchasedPackage } from "../../core/src";
import rulesJson from "../../shared/rules.json";
import seedJson from "../../shared/seed.json";
import {
  configure, can, canAction, rightsOf, defaultRights, roleCapabilities, servicePrice, toArabicTime, buildSlots, STATUS_LABEL_AR, sha256Hex,
  alternativeDoctors, nextFreeSlot, waitlistFor, noticesFor, messageFromTemplate, type PatientNotice, type TemplateFacts,
  type AlternativeOffer, type WaitlistEntry,
  type Appointment, type AppointmentStatus, type ClinicRules, type Seed, type Role, type StockItem,
} from "../../core/src";
import { applyTheme } from "./theme";

const rules = rulesJson as unknown as ClinicRules;
configure({ rules });

export interface Actor { id: string; role: Role; doctorId?: string; branchId?: string; displayNameAr: string; permissions?: string[]; rights?: Record<string, CapabilityRights> }

/** The patient side has no accounts in this scope: booking starts as the demo patient. */
export const PATIENT_ACTOR: Actor = { id: "pat-demo", role: "PATIENT", displayNameAr: "مريم أحمد" };

interface Store {
  rules: ClinicRules;
  seed: Seed;
  actor: Actor | null;
  theme: string;
  signIn: (username: string, password: string, remember?: boolean) => { ok: boolean; error?: string };
  signInAsPatient: () => void;
  setStaffPassword: (staffId: string, password: string) => void;
  /** The manager gives one account its own capabilities, independent of its role. */
  setStaffPermissions: (staffId: string, capabilities: string[]) => void;
  /** Flip one action right (عرض/إضافة/تعديل/حذف/إخفاء) for one capability on one account. */
  setStaffRight: (staffId: string, capability: string, action: ActionRight, on: boolean) => void;
  /** كل الإجراءات مرة واحدة للصلاحية الواحدة. */
  setStaffRights: (staffId: string, capability: string, rights: CapabilityRights) => void;
  /** نسخ صلاحيات حساب لحساب تاني بالكامل: القدرات والإجراءات. */
  copyStaffPermissions: (fromId: string, toId: string) => void;
  /** تعطيل حساب من غير حذفه. */
  setStaffActive: (staffId: string, on: boolean) => void;
  /** The signed-in account's rights for one capability, for action-level gates. */
  canAction: (capability: string, action: ActionRight) => boolean;
  setPatientPassword: (patientId: string, password: string) => void;
  logout: () => void;
  setTheme: (id: string) => void;
  can: (capability: string) => boolean;
  appointmentsFor: (opts?: { date?: string; doctorId?: string; branchId?: string }) => Appointment[];
  book: (input: { serviceId: string; doctorId: string; date: string; slotTime: string; patientNameAr: string; patientPhone: string; password?: string }) => Appointment | null;
  buyPackage: (input: { offerId: string; doctorId: string; date: string; slotTime: string; patientNameAr: string; patientPhone: string }) => { id: string } | null;
  addFamilyMember: (input: { patientId: string; fullNameAr: string; relationAr: string; age: number }) => void;
  removeFamilyMember: (id: string) => void;
  setStatus: (id: string, status: AppointmentStatus) => void;
  toggleDepartment: (id: string) => void;
  moveDepartment: (id: string, dir: -1 | 1) => void;
  renameDepartment: (id: string, nameAr: string) => void;
  moveService: (serviceId: string, departmentId: string) => void;
  slotsFor: (doctorId: string, date: string) => { slotTime: string; available: boolean }[];
  /** A day with a schedule but no free slot left — the booking side offers alternatives and the waiting list. */
  dayIsFull: (doctorId: string, date: string) => boolean;
  /** Doctors who give the same service and their earliest day with room. */
  alternativesFor: (serviceId: string, doctorId: string, fromDate: string) => AlternativeOffer[];
  waitlist: WaitlistEntry[];
  addToWaitlist: (input: { patientNameAr: string; patientPhone: string; serviceId: string; doctorId: string; date: string; preferredTime?: "MORNING" | "EVENING" }) => WaitlistEntry;
  /** حالة المتابعة: منتظرة / تم الاتصال / ردت / لم ترد. */
  setWaitlistContact: (id: string, status: "NEW" | "CALLED" | "REPLIED" | "NO_ANSWER") => void;
  /** تقديم وتأخير يدوي في القائمة. */
  moveWaitlist: (id: string, dir: -1 | 1) => void;
  promoteFromWaitlist: (id: string) => { ok: boolean; reason?: string };
  removeFromWaitlist: (id: string) => void;
  /** صورة غلاف صفحة البداية: نص الصورة أو null لما تتشال. */
  setHomeCover: (url: string | null) => void;
  /** تقييم الزيارة بعد ما تخلص: خدمة وطبيبة، ويظهر للإدارة. */
  addReview: (input: { appointmentId: string; doctorId: string; serviceId: string; patientId?: string | null; patientNameAr: string; rating: number; commentAr: string }) => void;
  /** تصفية الحساب آخر اليوم: تخفي إيراد اليوم عن السكرتيرة، والمدير بس يرجّعه. */
  toggleRevenueHidden: (date: string) => void;
  /** The month view's long press: close a day or mark it a holiday. */
  toggleClosedDay: (date: string) => void;
  toggleHoliday: (date: string) => void;
  /** The day/week/month switcher remembers the last choice per account. */
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  doctorSchedule: (doctorId: string) => Seed["doctorSchedules"][number] | undefined;
  serviceName: (serviceId: string) => string;
  price: (serviceId: string) => number;
  /** سعر الموعد كما اتسجل وقت الحجز، ولو قديم يرجع لسعر الخدمة الحالي. */
  appointmentPrice: (a: { serviceId: string; priceEgp?: number }) => number;
  /** الإيراد المعترف به للموعد: قيمة جلسة الباقة لو مغطّى بباقة، وإلا سعره. */
  appointmentRevenue: (a: { serviceId: string; priceEgp?: number; packageSessionValue?: number }) => number;
  doctorName: (doctorId: string) => string;
  statusLabel: (status: AppointmentStatus) => string;
  toast: string | null;
  notify: (message: string) => void;
  cloud: { connected: boolean; label: string };
  settings: ClinicSettings;
  updateSettings: (patch: Partial<ClinicSettings>) => void;
  addBranch: (input: { nameAr: string; addressAr: string; phone: string; workingHoursAr: string }) => string;
  updateBranch: (id: string, patch: Partial<Seed["branches"][number]>) => void;
  deleteBranch: (id: string) => { ok: boolean; reason?: string };
  resetLocalData: () => void;
  /** Wipes this browser's copy of the app data and reloads, for a device stuck on an old copy. */
  clearBrowserData: () => void;
  // Admin writes. Every one of them lands in the device store immediately.
  addDepartment: (input: { nameAr: string; descriptionAr: string }) => string;
  deleteDepartment: (id: string) => { ok: boolean; reason?: string };
  addService: (input: { departmentId: string; nameAr: string; priceEgp: number; durationMinutes: number }) => string;
  updateService: (id: string, patch: { priceEgp?: number; nameAr?: string; durationMinutes?: number; isActive?: boolean }) => void;
  deleteService: (id: string) => { ok: boolean; reason?: string };
  addDoctor: (input: { fullNameAr: string; titleAr: string; departmentId: string; branchId: string; experienceYears: number; photoUrl?: string }) => string;
  deleteDoctor: (id: string) => { ok: boolean; reason?: string };
  addOffer: (input: { titleAr: string; priceEgp: number; originalPriceEgp: number; sessionsCount: number; validUntil: string; serviceId?: string; departmentId?: string }) => string;
  deleteOffer: (id: string) => { ok: boolean; reason?: string };
  updateOffer: (id: string, patch: Partial<Seed["offers"][number]>) => void;
  addPatient: (input: { fullNameAr: string; phone: string }) => string;
  /** تسجيل حساب شخصي جديد: الاسم والموبايل والسن وكلمة المرور. */
  registerPatient: (input: { fullNameAr: string; phone: string; age?: number; password: string }) => { ok: boolean; error?: string };
  deletePatient: (id: string) => { ok: boolean; reason?: string };
  deleteAppointment: (id: string) => void;
  updateAppointment: (id: string, patch: Partial<Appointment>) => { ok: boolean; reason?: string };
  bookByStaff: (input: { serviceId: string; doctorId: string; date: string; slotTime: string; patientNameAr: string; patientPhone: string }) => Appointment | null;
  audit: AuditEntry[];
  /** The patient's own notices, read from her bookings. */
  notices: PatientNotice[];
  unreadNotices: number;
  markNoticesRead: () => void;
  /** Consumables, the low ones, and the two moves a clinic actually makes on them. */
  stock: StockItem[];
  lowStock: StockItem[];
  useStock: (id: string, amount?: number) => void;
  restock: (id: string, amount: number) => void;
  /** A ready WhatsApp message from the clinic's template table. */
  whatsappMessage: (templateId: string, facts: Partial<TemplateFacts>) => string;
  templates: Seed["whatsappTemplates"];
  updateDepartment: (id: string, patch: { nameAr?: string; descriptionAr?: string; imageFile?: string }) => void;
  updateDoctor: (id: string, patch: Partial<Seed["doctors"][number]>) => void;
  addStaff: (input: { fullNameAr: string; role: Role; phone: string; branchId: string; username: string; password: string; doctorId?: string | null }) => string;
  updateStaff: (id: string, patch: Partial<Seed["staff"][number]>) => void;
  deleteStaff: (id: string) => { ok: boolean; reason?: string };
  updatePatient: (id: string, patch: { fullNameAr?: string; phone?: string; age?: number }) => void;
  upsertSchedule: (doctorId: string, patch: { workingDays?: string; startTime?: string; endTime?: string; breakStart?: string; breakEnd?: string; slotDurationMinutes?: number; isActive?: boolean; perDay?: Record<string, { startTime: string; endTime: string; breakStart?: string; breakEnd?: string; slotDurationMinutes?: number }> }) => void;
  doctorServicesFor: (doctorId: string) => string[];
  setDoctorServices: (doctorId: string, serviceIds: string[]) => void;
  /** "demo" until the clinic starts its own database; the demo note hangs off this. */
  mode: "demo" | "live";
  exportBackup: () => string;
  startCleanDatabase: () => void;
}

const StoreContext = createContext<Store | null>(null);

const THEME_KEY = "candles.theme";
// Every change is written to this device so a booking or a status change survives
// a restart with no server and no Turso credentials. When Turso is configured the
// same seed syncs across devices; until then this is the source of truth per device.
const SEED_KEY = "candles.seed.v1";
const AUDIT_KEY = "candles.audit.v1";
const NOTICES_SEEN_KEY = "candles.notices.seen.v1";
const MODE_KEY = "candles.mode.v1";

export interface AuditEntry {
  id: string;
  at: string;            // ISO timestamp
  actor: string;         // who did it
  action: "ADD" | "EDIT" | "DELETE" | "ARCHIVE" | "CANCEL" | "STATUS";
  entity: string;        // القسم / الخدمة / الطبيب / الباقة / الحساب / الموعد
  entityName: string;
  note?: string;
}

const STATUS_AR: Record<string, string> = {
  CONFIRMED: "مؤكد", WAITING: "في الانتظار", IN_PROGRESS: "جلسة جارية", COMPLETED: "مكتمل", CANCELLED: "ملغي", NO_SHOW: "لم يحضر",
};

function loadAudit(): AuditEntry[] {
  try { return JSON.parse(localStorage.getItem(AUDIT_KEY) ?? "[]") as AuditEntry[]; } catch { return []; }
}
const ACTOR_KEY = "candles.actor.v1";

/**
 * Bump this whenever `shared/seed.json` changes its accounts or its reference data.
 * A device keeps its own copy of the seed in local storage; with no version on that
 * copy it keeps checking a password against an older seed forever, which is how a
 * correct password gets refused after a deploy.
 */
export const SEED_VERSION = 5;

const BUNDLE = seedJson as unknown as Seed;

/** Clinic-level settings the manager edits on the settings screen. They live in the
 *  device seed, so they persist and reach every surface through `store.rules`. */
export type ViewMode = "day" | "week" | "month";

export interface ClinicSettings {
  nameAr: string; nameEn: string; productName: string;
  timezone: string; currency: string;
  consultNew: number; consultFollowUp: number; consultOnline: number;
  /** Both off by default: the patient sees the service, its department and its doctors only. */
  showPriceToPatient: boolean;
  showDurationToPatient: boolean;
}

const DEFAULT_SETTINGS: ClinicSettings = {
  nameAr: rules.clinic.nameAr,
  nameEn: rules.clinic.nameEn,
  productName: rules.clinic.productName,
  timezone: rules.timezone,
  currency: rules.currency,
  consultNew: rules.consultFees.newVisit,
  consultFollowUp: rules.consultFees.followUp,
  consultOnline: rules.consultFees.online,
  showPriceToPatient: false,
  showDurationToPatient: false,
};

function settingsOf(seed: Seed): ClinicSettings {
  const stored = (seed as { settings?: Partial<ClinicSettings> }).settings;
  return { ...DEFAULT_SETTINGS, ...(stored ?? {}) };
}

/** Fingerprint of the bundled accounts and reference data: catches a seed edit that forgot the bump. */
function bundleFingerprint(): string {
  return sha256Hex(JSON.stringify({
    version: SEED_VERSION,
    staff: BUNDLE.staff.map((s) => [s.id, s.username, s.passwordHash, s.role, s.isActive]),
    departments: BUNDLE.departments.map((d) => d.id),
    services: BUNDLE.services.map((s) => [s.id, s.priceEgp, s.durationMinutes]),
    doctors: BUNDLE.doctors.map((d) => d.id),
    offers: BUNDLE.offers.map((o) => o.id),
    patients: BUNDLE.patients.map((x) => [x.id, x.passwordHash ?? null]),
  }));
}

function freshBundle(): Seed {
  return structuredClone(BUNDLE);
}

function readMode(): "demo" | "live" {
  try { return (localStorage.getItem(MODE_KEY) as "demo" | "live" | null) ?? "demo"; } catch { return "demo"; }
}

/** Write the device copy together with the seed version it came from. */
function writeSeed(seed: Seed): void {
  try {
    localStorage.setItem(SEED_KEY, JSON.stringify({ version: SEED_VERSION, fingerprint: bundleFingerprint(), seed }));
  } catch {}
}

function isSeedShape(value: unknown): value is Seed {
  const s = value as Seed | null;
  if (!s || typeof s !== "object") return false;
  if (!Array.isArray(s.staff) || s.staff.length === 0) return false;
  if (!s.staff.every((x) => x && typeof x.id === "string" && typeof x.username === "string" && typeof x.role === "string")) return false;
  return ["departments", "services", "doctors", "appointments", "offers", "patients", "doctorSchedules", "doctorServices"]
    .every((k) => Array.isArray((s as unknown as Record<string, unknown>)[k]));
}

function unionById<T extends { id: string }>(base: T[], extra: T[]): T[] {
  return [...base, ...extra.filter((x) => !base.some((y) => y.id === x.id))];
}

/**
 * A copy stored by an older seed: keep what the clinic made itself (patients,
 * appointments, its own rows) and take accounts and reference data from the bundle.
 */
function reseedFromBundle(stored: Seed): Seed {
  const b = freshBundle();
  return {
    ...b,
    staff: unionById(b.staff, stored.staff ?? []),
    departments: unionById(b.departments, stored.departments ?? []),
    services: unionById(b.services, stored.services ?? []),
    doctors: unionById(b.doctors, stored.doctors ?? []),
    offers: unionById(b.offers, stored.offers ?? []),
    doctorSchedules: unionById(b.doctorSchedules, stored.doctorSchedules ?? []),
    doctorServices: [
      ...b.doctorServices,
      ...(stored.doctorServices ?? []).filter(
        (x) => !b.doctorServices.some((y) => y.doctorId === x.doctorId && y.serviceId === x.serviceId)),
    ],
    patients: stored.patients ?? b.patients,
    appointments: stored.appointments ?? b.appointments,
    purchasedPackages: stored.purchasedPackages ?? b.purchasedPackages,
    familyMembers: stored.familyMembers ?? b.familyMembers,
    reviews: stored.reviews ?? b.reviews,
  };
}

/** Never leave a device with no way in: an active admin account always exists. */
function ensureAdmin(seed: Seed): Seed {
  if (seed.staff.some((s) => s.role === "ADMIN" && s.isActive)) return seed;
  const admin = BUNDLE.staff.find((s) => s.role === "ADMIN");
  if (!admin) return seed;
  return { ...seed, staff: unionById([{ ...admin, isActive: true }], seed.staff) };
}

/** A patient signs in with her mobile number; compare digits only. */
function phoneKey(value: string): string {
  return (value ?? "").replace(/\D/g, "").replace(/^0+/, "");
}

function patientAccount(seed: Seed, login: string) {
  const key = phoneKey(login);
  if (!key) return undefined;
  return seed.patients.find((x) => x.passwordHash && phoneKey(x.phone) === key);
}

/** The seeded demo patient keeps the documented demo password on every device. */
function ensureDemoPatient(seed: Seed): Seed {
  const demo = BUNDLE.patients[0];
  if (!demo?.passwordHash) return seed;
  const stored = seed.patients.find((x) => x.id === demo.id);
  if (!stored || stored.passwordHash) return seed;
  return {
    ...seed,
    patients: seed.patients.map((x) => (x.id === demo.id ? { ...x, passwordHash: demo.passwordHash } : x)),
  };
}

/** نسخة مقروءة من كلمة المرور: بتتنسخ من الحزمة لما الحساب لسه على كلمة المرور الأصلية. */
function ensureStaffPlainPasswords(seed: Seed): Seed {
  let changed = false;
  const staff = seed.staff.map((s) => {
    if (s.passwordPlain) return s;
    const bundled = BUNDLE.staff.find((b) => b.id === s.id);
    if (!bundled?.passwordPlain || bundled.passwordHash !== s.passwordHash) return s;
    changed = true;
    return { ...s, passwordPlain: bundled.passwordPlain };
  });
  return changed ? { ...seed, staff } : seed;
}

function loadSeedLocal(): Seed {
  let raw: string | null = null;
  try { raw = localStorage.getItem(SEED_KEY); } catch { return freshBundle(); }
  if (!raw) return freshBundle();
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return freshBundle(); }
  const holder = parsed as { version?: unknown; fingerprint?: unknown; seed?: unknown } | null;
  const wrapped = !!holder && typeof holder === "object" && holder.seed !== undefined;
  const stored: unknown = wrapped ? holder!.seed : parsed;
  const version = wrapped && typeof holder!.version === "number"
    ? holder!.version
    : (typeof (stored as { seedVersion?: unknown } | null)?.seedVersion === "number"
        ? (stored as { seedVersion: number }).seedVersion
        : null);
  const fingerprint = wrapped && typeof holder!.fingerprint === "string" ? holder!.fingerprint : null;

  // Unusable copy: fall back to the bundled seed rather than locking the device out.
  if (!isSeedShape(stored)) return freshBundle();

  if (version === null) {
    // A copy from a deploy that stored no version: there is no telling how old it is.
    // Demo data is replaced; a database the clinic started itself is kept, with the
    // bundled admin account put back if its own accounts have none.
    return ensureStaffPlainPasswords(ensureDemoPatient(readMode() === "live" ? ensureAdmin(stored) : freshBundle()));
  }
  if (version < SEED_VERSION || fingerprint !== bundleFingerprint()) return ensureStaffPlainPasswords(ensureDemoPatient(reseedFromBundle(stored)));
  return ensureStaffPlainPasswords(ensureDemoPatient(stored));
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [seed, setSeed] = useState<Seed>(loadSeedLocal);
  const [actor, setActor] = useState<Actor | null>(() => {
    try {
      const raw = localStorage.getItem(ACTOR_KEY);
      if (!raw) return null;
      const saved = JSON.parse(raw) as { staffId?: string; patientId?: string; patient?: boolean };
      if (saved.patient) return PATIENT_ACTOR;
      if (saved.patientId) {
        const p = seed.patients.find((x) => x.id === saved.patientId);
        if (!p) return null;
        return { id: p.id, role: "PATIENT" as Role, displayNameAr: p.fullNameAr };
      }
      const staff = seed.staff.find((s) => s.id === saved.staffId);
      if (!staff || !staff.isActive) return null;
      return {
        id: staff.id, role: staff.role as Role, doctorId: staff.doctorId ?? undefined,
        branchId: staff.branchId ?? undefined, displayNameAr: staff.fullNameAr,
        permissions: staff.permissions, rights: staff.rights,
      };
    } catch { return null; }
  });
  const [theme, setThemeState] = useState<string>(() => localStorage.getItem(THEME_KEY) ?? "base");
  const [toast, setToast] = useState<string | null>(null);
  const [audit, setAudit] = useState<AuditEntry[]>(loadAudit);
  const [noticesSeenAt, setNoticesSeenAt] = useState<string>(() => {
    try { return localStorage.getItem(NOTICES_SEEN_KEY) ?? ""; } catch { return ""; }
  });
  const [mode, setMode] = useState<"demo" | "live">(() =>
    (localStorage.getItem(MODE_KEY) as "demo" | "live" | null) ?? "demo");

  const settings = useMemo(() => settingsOf(seed), [seed]);
  const effectiveRules = useMemo<ClinicRules>(() => ({
    ...rules,
    clinic: { ...rules.clinic, nameAr: settings.nameAr, nameEn: settings.nameEn, productName: settings.productName },
    timezone: settings.timezone,
    currency: settings.currency,
    consultFees: { newVisit: settings.consultNew, followUp: settings.consultFollowUp, online: settings.consultOnline },
  }), [settings]);

  useEffect(() => { configure({ rules: effectiveRules }); }, [effectiveRules]);

  useEffect(() => {
    try { localStorage.setItem(AUDIT_KEY, JSON.stringify(audit.slice(0, 300))); } catch {}
  }, [audit]);

  const log = useCallback((entry: Omit<AuditEntry, "id" | "at" | "actor">) => {
    setAudit((prev) => [{
      ...entry,
      id: `aud-${Date.now().toString(36)}${Math.floor(Math.random() * 900 + 100)}`,
      at: new Date().toISOString(),
      actor: actor?.displayNameAr ?? "مدير النظام",
    }, ...prev]);
  }, []);

  useEffect(() => { applyTheme(theme); }, [theme]);

  useEffect(() => { writeSeed(seed); }, [seed]);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 2600);
  }, [actor]);

  const setTheme = useCallback((id: string) => {
    setThemeState(id);
    localStorage.setItem(THEME_KEY, id);
    notify(`تم تطبيق الثيم: ${rules.themes.find((t) => t.id === id)?.nameAr ?? id}`);
  }, [notify]);

  const signIn = useCallback<Store["signIn"]>((username, password, remember = true) => {
    const login = username.trim();
    const user = seed.staff.find((s) => s.username.toLowerCase() === login.toLowerCase());
    // Two different failures, said differently: the account itself, or the password.
    if (!user) {
      // Not a staff username: try a patient account, whose username is her mobile number.
      const patient = patientAccount(seed, login);
      if (!patient) return { ok: false, error: "الحساب مش موجود — اتأكد من اسم المستخدم أو رقم الموبايل" };
      if (!patient.passwordHash || sha256Hex(password) !== patient.passwordHash) {
        return { ok: false, error: "كلمة المرور غلط" };
      }
      const patientActor: Actor = { id: patient.id, role: "PATIENT", displayNameAr: patient.fullNameAr };
      setActor(patientActor);
      try { localStorage.setItem(ACTOR_KEY, JSON.stringify({ patientId: patient.id })); } catch {}
      return { ok: true };
    }
    if (!user.isActive) return { ok: false, error: "الحساب موقوف — تواصل مع مدير النظام" };
    if (!user.passwordHash || sha256Hex(password) !== user.passwordHash) {
      return { ok: false, error: "كلمة المرور غلط" };
    }
    const actor: Actor = {
      id: user.id, role: user.role, doctorId: user.doctorId ?? undefined,
      branchId: user.branchId ?? undefined, displayNameAr: user.fullNameAr,
      permissions: user.permissions, rights: user.rights,
    };
    setActor(actor);
    /* «تذكرني» مقفولة = الجلسة دي بس، وأول ما الصفحة تتقفل الدخول يروح. */
    try {
      if (remember) localStorage.setItem(ACTOR_KEY, JSON.stringify({ staffId: user.id }));
      else localStorage.removeItem(ACTOR_KEY);
    } catch {}
    return { ok: true };
  }, [seed]);

  const signInAsPatient = useCallback(() => {
    setActor(PATIENT_ACTOR);
    try { localStorage.setItem(ACTOR_KEY, JSON.stringify({ patient: true })); } catch {}
  }, []);

  const setStaffRight = useCallback<Store["setStaffRight"]>((staffId, capability, action, on) => {
    const st = seed.staff.find((x) => x.id === staffId);
    if (!st) return;
    const base: Record<string, CapabilityRights> = st.rights ?? {};
    const baseCaps = st.permissions ?? roleCapabilities(st.role);
    const current = base[capability] ?? defaultRights(baseCaps.includes(capability));
    const next: Record<string, CapabilityRights> = { ...base, [capability]: { ...current, [action]: on } };
    setSeed((prev) => ({
      ...prev,
      staff: prev.staff.map((x) => (x.id === staffId ? { ...x, rights: next } : x)),
    }));
    log({ action: "EDIT", entity: "الصلاحيات", entityName: st.fullNameAr, note: `${capability} · ${action === "view" ? "عرض" : action === "add" ? "إضافة" : action === "edit" ? "تعديل" : action === "delete" ? "حذف" : "إخفاء"}: ${on ? "ممنوح" : "موقوف"}` });
    setActor((prev) => (prev && prev.id === staffId ? { ...prev, rights: next } : prev));
  }, [seed.staff, log]);

  const canActionFor = useCallback<Store["canAction"]>(
    (capability, action) => (actor ? canAction(actor, capability, action) : false),
    [actor],
  );

  const setStaffPermissions = useCallback<Store["setStaffPermissions"]>((staffId, capabilities) => {
    const s = seed.staff.find((x) => x.id === staffId);
    setSeed((prev) => ({
      ...prev,
      staff: prev.staff.map((x) => (x.id === staffId ? { ...x, permissions: capabilities, rights: undefined } : x)),
    }));
    /* The manager must not lock himself out of the permissions screen. */
    if (s?.role === "ADMIN" && !capabilities.includes("settings.manage")) {
      notify("لا يمكن إزالة صلاحية الإعدادات من حساب مدير النظام");
      return;
    }
    log({ action: "EDIT", entity: "الصلاحيات", entityName: s?.fullNameAr ?? staffId, note: `${capabilities.length} صلاحية` });
    /* Keep the signed-in account in step with what was just saved. */
    setActor((prev) => (prev && prev.id === staffId ? { ...prev, permissions: capabilities, rights: undefined } : prev));
    notify("تم حفظ صلاحيات الحساب");
  }, [seed.staff, log, notify]);

  const setStaffRights = useCallback<Store["setStaffRights"]>((staffId, capability, rights) => {
    const st = seed.staff.find((x) => x.id === staffId);
    if (!st) return;
    const base: Record<string, CapabilityRights> = st.rights ?? {};
    const next = { ...base, [capability]: rights };
    setSeed((prev) => ({ ...prev, staff: prev.staff.map((x) => (x.id === staffId ? { ...x, rights: next } : x)) }));
    const on = (["view", "add", "edit", "delete"] as ActionRight[]).filter((a) => rights[a]).length;
    log({ action: "EDIT", entity: "الصلاحيات", entityName: st.fullNameAr, note: `${capability} · ${on === 0 ? "كل الإجراءات موقوفة" : `${on} إجراء ممنوح`}` });
    setActor((prev) => (prev && prev.id === staffId ? { ...prev, rights: next } : prev));
  }, [seed.staff, log]);

  const copyStaffPermissions = useCallback<Store["copyStaffPermissions"]>((fromId, toId) => {
    const from = seed.staff.find((x) => x.id === fromId);
    const to = seed.staff.find((x) => x.id === toId);
    if (!from || !to) return;
    const caps = from.permissions ?? roleCapabilities(from.role);
    if (to.role === "ADMIN" && !caps.includes("settings.manage")) {
      notify("لا يمكن نسخ صلاحيات بلا «الإعدادات» إلى حساب مدير النظام");
      return;
    }
    setSeed((prev) => ({
      ...prev,
      staff: prev.staff.map((x) => (x.id === toId ? { ...x, permissions: caps, rights: from.rights } : x)),
    }));
    setActor((prev) => (prev && prev.id === toId ? { ...prev, permissions: caps, rights: from.rights } : prev));
    log({ action: "EDIT", entity: "الصلاحيات", entityName: to.fullNameAr, note: `نسخ من ${from.fullNameAr}` });
    notify(`تم نسخ صلاحيات ${from.fullNameAr} إلى ${to.fullNameAr}`);
  }, [seed.staff, log, notify]);

  const setStaffActive = useCallback<Store["setStaffActive"]>((staffId, on) => {
    const st = seed.staff.find((x) => x.id === staffId);
    if (!st) return;
    if (!on && actor?.id === staffId) {
      notify("لا يمكنك تعطيل حسابك انت — سجّل الدخول بحساب مدير تاني");
      return;
    }
    setSeed((prev) => ({ ...prev, staff: prev.staff.map((x) => (x.id === staffId ? { ...x, isActive: on } : x)) }));
    log({ action: "EDIT", entity: "موظف", entityName: st.fullNameAr, note: on ? "تفعيل الحساب" : "تعطيل الحساب" });
    notify(on ? "تم تفعيل الحساب" : "تم تعطيل الحساب");
  }, [seed.staff, actor, log, notify]);

  const setStaffPassword = useCallback<Store["setStaffPassword"]>((staffId, password) => {
    setSeed((prev) => ({
      ...prev,
      staff: prev.staff.map((s) => (s.id === staffId ? { ...s, passwordHash: sha256Hex(password), passwordPlain: password } : s)),
    }));
    const s = seed.staff.find((x) => x.id === staffId);
    log({ action: "EDIT", entity: "موظف", entityName: s?.fullNameAr ?? staffId, note: "إعادة تعيين كلمة المرور" });
    notify("تم تحديث كلمة المرور");
  }, [seed, log, notify]);
  const setPatientPassword = useCallback<Store["setPatientPassword"]>((patientId, password) => {
    setSeed((prev) => ({
      ...prev,
      patients: prev.patients.map((p) => (p.id === patientId ? { ...p, passwordHash: sha256Hex(password) } : p)),
    }));
    const p = seed.patients.find((x) => x.id === patientId);
    log({ action: "EDIT", entity: "حساب", entityName: p?.fullNameAr ?? patientId, note: "كلمة مرور الحساب" });
    notify("تم تحديث كلمة مرور الحساب");
  }, [seed, log, notify]);

  const logout = useCallback(() => {
    setActor(null);
    try { localStorage.removeItem(ACTOR_KEY); } catch {}
  }, []);

  const canDo = useCallback((capability: string) => (actor ? can(actor, capability) : false), [actor]);

  const appointmentsFor = useCallback<Store["appointmentsFor"]>((opts = {}) => {
    if (!actor) return [];
    let list = seed.appointments.filter((a) => !opts.date || a.appointmentDate === opts.date);
    if (opts.doctorId) list = list.filter((a) => a.doctorId === opts.doctorId);
    if (opts.branchId) list = list.filter((a) => a.branchId === opts.branchId);
    if (actor.role === "DOCTOR") list = list.filter((a) => a.doctorId === actor.doctorId);
    if (actor.role === "PATIENT") list = list.filter((a) => a.patientId === actor.id);
    return [...list].sort((a, b) => a.slotTime.localeCompare(b.slotTime));
  }, [actor, seed]);

  const notices = useMemo<PatientNotice[]>(() => {
    const patientId = actor?.role === "PATIENT" ? actor.id : undefined;
    const svcName = (id: string) => seed.services.find((x) => x.id === id)?.nameAr ?? id;
    const docName = (id: string) => seed.doctors.find((x) => x.id === id)?.fullNameAr ?? id;
    return noticesFor(seed.appointments, patientId, svcName, docName);
  }, [actor, seed]);

  const unreadNotices = useMemo(
    () => (noticesSeenAt ? notices.filter((n) => n.at > noticesSeenAt).length : notices.length),
    [notices, noticesSeenAt],
  );

  const markNoticesRead = useCallback(() => {
    const now = new Date().toISOString();
    setNoticesSeenAt(now);
    try { localStorage.setItem(NOTICES_SEEN_KEY, now); } catch {}
  }, []);

  const whatsappMessage = useCallback(
    (templateId: string, facts: Partial<TemplateFacts>) => messageFromTemplate(seed.whatsappTemplates, templateId, facts),
    [seed.whatsappTemplates],
  );

  /** A slot is taken when another live appointment already sits on it. */
  const slotTaken = (doctorId: string, date: string, slotTime: string, exceptId?: string) =>
    seed.appointments.some((a) => a.id !== exceptId && a.doctorId === doctorId
      && a.appointmentDate === date && a.slotTime === slotTime && a.status !== "CANCELLED");

  const book = useCallback<Store["book"]>((input) => {
    if (slotTaken(input.doctorId, input.date, input.slotTime)) {
      notify("الوقت ده اتحجز بالفعل — اختاري وقت تاني");
      return null;
    }
    const service = seed.services.find((s) => s.id === input.serviceId)!;
    // A booking makes (or finds) her patient record, so the same mobile number always
    // maps to one account and her bookings follow her.
    const key = phoneKey(input.patientPhone);
    let patient = actor?.role === "PATIENT"
      ? seed.patients.find((p) => p.id === actor.id)
      : seed.patients.find((p) => key && phoneKey(p.phone) === key);
    if (!patient && key) {
      patient = {
        id: `pat-${Date.now().toString(36)}`, fullNameAr: input.patientNameAr.trim(),
        phone: input.patientPhone.trim(), ...(input.password ? { passwordHash: sha256Hex(input.password) } : {}),
      };
      setSeed((prev) => ({ ...prev, patients: [...prev.patients, patient!] }));
    } else if (patient && input.password && !patient.passwordHash) {
      // Only a patient with no account yet gets the password she typed at booking;
      // knowing a mobile number must never reset an existing account's password.
      const hash = sha256Hex(input.password);
      setSeed((prev) => ({ ...prev, patients: prev.patients.map((p) => (p.id === patient!.id ? { ...p, passwordHash: hash } : p)) }));
    }
    const appointment: Appointment = {
      id: `apt-${Date.now().toString(36)}`,
      bookingCode: `CC-${Math.floor(80000 + Math.random() * 19999)}`,
      patientId: patient?.id ?? (actor?.role === "PATIENT" ? actor.id : null),
      patientNameAr: input.patientNameAr,
      patientPhone: input.patientPhone,
      doctorId: input.doctorId,
      serviceId: input.serviceId,
      branchId: seed.doctors.find((d) => d.id === input.doctorId)?.branchId ?? "br-mansoura",
      appointmentDate: input.date,
      slotTime: input.slotTime,
      durationMinutes: service.durationMinutes,
      priceEgp: service.priceEgp,
      status: "CONFIRMED",
      source: "WEB",
      notes: "",
    };
    setSeed((prev) => ({
      ...prev,
      appointments: [...prev.appointments, appointment],
      /* حجزت فعلاً — تخرج من قائمة الانتظار لوحدها. */
      waitlist: ((prev.waitlist ?? []) as WaitlistEntry[]).map((w) =>
        w.status === "WAITING" && key && phoneKey(w.patientPhone) === key ? { ...w, status: "PLACED" as const } : w),
    }));
    return appointment;
  }, [actor, seed]);

  /** Booking a package buys it (a record under «باقاتي») and books its first session. */
  const buyPackage = useCallback<Store["buyPackage"]>((input) => {
    const offer = seed.offers.find((o) => o.id === input.offerId);
    if (!offer) return null;
    // A package sells one named service; older offers without one keep the old pick.
    const linked = offer.serviceId ? seed.services.find((s) => s.id === offer.serviceId && s.isActive) : undefined;
    const service = linked ?? seed.doctorServices
      .filter((x) => x.doctorId === input.doctorId)
      .map((x) => seed.services.find((s) => s.id === x.serviceId))
      .find((s) => !!s && s.isActive) ?? seed.services.find((s) => s.isActive);
    if (!service) return null;
    const appointment = book({ ...input, serviceId: service.id });
    if (!appointment) return null;
    const pkg = {
      id: `pkg-${Date.now().toString(36)}`,
      patientId: appointment.patientId ?? "",
      offerId: offer.id,
      sessionsTotal: offer.sessionsCount,
      sessionsUsed: 0,
      purchasedAt: new Date().toISOString().slice(0, 10),
      expiresAt: offer.validUntil,
      status: "ACTIVE",
    };
    setSeed((prev) => ({ ...prev, purchasedPackages: [...prev.purchasedPackages, pkg as unknown as (typeof prev.purchasedPackages)[number]] }));
    return pkg;
  }, [book, seed]);

  const addFamilyMember = useCallback<Store["addFamilyMember"]>((input) => {
    setSeed((prev) => ({
      ...prev,
      familyMembers: [...((prev.familyMembers ?? []) as unknown[]), { id: `fam-${Date.now().toString(36)}`, ...input }],
    }));
  }, []);

  const removeFamilyMember = useCallback((id: string) => {
    setSeed((prev) => ({ ...prev, familyMembers: ((prev.familyMembers ?? []) as { id: string }[]).filter((f) => f.id !== id) }));
  }, []);

  /** Changing a booking's state is a logged act, and it stamps updatedAt so the patient's notice fires. */
  const setStatus = useCallback((id: string, status: AppointmentStatus) => {
    const a = seed.appointments.find((x) => x.id === id);
    /* A doctor may only change the state of her own bookings. */
    if (actor?.role === "DOCTOR" && (!a || a.doctorId !== actor.doctorId)) {
      notify("يمكنك تعديل مواعيدك أنت فقط");
      return;
    }
    const at = new Date().toISOString();
    setSeed((prev) => ({
      ...prev,
      appointments: prev.appointments.map((x) => (x.id === id ? { ...x, status, updatedAt: at } : x)),
    }));
    /* إنهاء زيارة على باقة: تتخصم جلسة واحدة، مرة واحدة بس للموعد الواحد. */
    if (a && status === "COMPLETED" && a.status !== "COMPLETED" && a.patientId && !a.packageSessionUsed) {
      const covered = ((seed.purchasedPackages ?? []) as unknown as PurchasedPackage[]).some((pk) => {
        const offer = seed.offers.find((o) => o.id === pk.offerId);
        return pk.patientId === a.patientId && pk.status === "ACTIVE" && offer?.serviceId === a.serviceId
          && pk.sessionsUsed < pk.sessionsTotal;
      });
      if (covered) {
        const covering = ((seed.purchasedPackages ?? []) as unknown as PurchasedPackage[]).find((pk) => {
          const offer = seed.offers.find((o) => o.id === pk.offerId);
          return pk.patientId === a.patientId && pk.status === "ACTIVE" && offer?.serviceId === a.serviceId
            && pk.sessionsUsed < pk.sessionsTotal;
        });
        const coveringOffer = covering ? seed.offers.find((o) => o.id === covering.offerId) : undefined;
        /* الباقة بتتحسب جلسة بجلسة: قيمة الجلسة = سعر الباقة ÷ عدد جلساتها. */
        const perSession = coveringOffer && coveringOffer.sessionsCount > 0
          ? Math.round(coveringOffer.priceEgp / coveringOffer.sessionsCount) : undefined;
        setSeed((prev) => ({
          ...prev,
          appointments: prev.appointments.map((x) => (x.id === id
            ? { ...x, packageSessionUsed: true, packageId: covering?.id, packageSessionValue: perSession } : x)),
          purchasedPackages: (prev.purchasedPackages as unknown as PurchasedPackage[]).map((pk) => {
            const offer = prev.offers.find((o) => o.id === pk.offerId);
            if (pk.patientId !== a.patientId || pk.status !== "ACTIVE" || offer?.serviceId !== a.serviceId) return pk;
            if (pk.sessionsUsed >= pk.sessionsTotal) return pk;
            const used = pk.sessionsUsed + 1;
            return { ...pk, sessionsUsed: used, status: used >= pk.sessionsTotal ? "COMPLETED" : pk.status };
          }) as unknown as typeof prev.purchasedPackages,
        }));
      }
    }
    /* إنهاء زيارة بيستهلك من المخزون اللي الخدمة محتاجاه. */
    if (a && status === "COMPLETED" && a.status !== "COMPLETED") {
      const svc = seed.services.find((x) => x.id === a.serviceId);
      const items = svc?.consumes ?? [];
      if (items.length) {
        setSeed((prev) => ({
          ...prev,
          stock: ((prev.stock ?? []) as StockItem[]).map((it) => {
            const use = items.find((c) => c.stockItemId === it.id);
            return use ? { ...it, quantity: Math.max(0, it.quantity - use.quantity) } : it;
          }),
        }));
        log({ action: "EDIT", entity: "المخزون", entityName: svc?.nameAr ?? a.serviceId,
          note: items.map((c) => `${((seed.stock ?? []) as StockItem[]).find((x) => x.id === c.stockItemId)?.nameAr ?? c.stockItemId} −${c.quantity}`).join(" · ") });
      }
    }
    if (a && a.status !== status) {
      log({
        action: status === "CANCELLED" ? "CANCEL" : "STATUS",
        entity: "الموعد",
        entityName: `${a.bookingCode} — ${a.patientNameAr}`,
        note: `${STATUS_AR[a.status] ?? a.status} → ${STATUS_AR[status] ?? status}`,
      });
    }
  }, [seed, log]);

  const stock: StockItem[] = useMemo(
    () => ((seed.stock ?? []) as StockItem[]).slice().sort((a, b) => (a.quantity - a.minQuantity) - (b.quantity - b.minQuantity)),
    [seed.stock],
  );
  const lowStock = useMemo(() => stock.filter((x) => x.quantity <= x.minQuantity), [stock]);

  const moveStock = useCallback((id: string, delta: number) => {
    const item = ((seed.stock ?? []) as StockItem[]).find((x) => x.id === id);
    if (!item) return;
    const next = Math.max(0, item.quantity + delta);
    setSeed((prev) => ({
      ...prev,
      stock: ((prev.stock ?? []) as StockItem[]).map((x) => (x.id === id ? { ...x, quantity: next } : x)),
    }));
    log({
      action: "EDIT",
      entity: "المخزون",
      entityName: item.nameAr,
      note: `${item.quantity} → ${next} ${item.unitAr}`,
    });
  }, [seed.stock, log]);
  const useStock = useCallback((id: string, amount = 1) => moveStock(id, -Math.abs(amount)), [moveStock]);
  const restock = useCallback((id: string, amount: number) => moveStock(id, Math.abs(amount)), [moveStock]);

  const toggleDepartment = useCallback((id: string) => {
    setSeed((prev) => ({
      ...prev,
      departments: prev.departments.map((d) => (d.id === id ? { ...d, isActive: !d.isActive } : d)),
    }));
  }, []);

  const moveDepartment = useCallback((id: string, dir: -1 | 1) => {
    setSeed((prev) => {
      const sorted = [...prev.departments].sort((a, b) => a.sortOrder - b.sortOrder);
      const index = sorted.findIndex((d) => d.id === id);
      const target = index + dir;
      if (index < 0 || target < 0 || target >= sorted.length) return prev;
      const a = sorted[index]; const b = sorted[target];
      const next = prev.departments.map((d) =>
        d.id === a.id ? { ...d, sortOrder: b.sortOrder } : d.id === b.id ? { ...d, sortOrder: a.sortOrder } : d);
      return { ...prev, departments: next };
    });
  }, []);

  const renameDepartment = useCallback((id: string, nameAr: string) => {
    setSeed((prev) => ({
      ...prev,
      departments: prev.departments.map((d) => (d.id === id ? { ...d, nameAr } : d)),
    }));
  }, []);

  const moveService = useCallback((serviceId: string, departmentId: string) => {
    setSeed((prev) => ({
      ...prev,
      services: prev.services.map((s) => (s.id === serviceId ? { ...s, departmentId } : s)),
    }));
  }, []);

  const slotsFor = useCallback<Store["slotsFor"]>((doctorId, date) => {
    const schedule = seed.doctorSchedules.find((s) => s.doctorId === doctorId && s.isActive);
    if (!schedule) return [];
    const booked = seed.appointments
      .filter((a) => a.doctorId === doctorId && a.appointmentDate === date && a.status !== "CANCELLED")
      .map((a) => a.slotTime);
    return buildSlots(schedule, date, booked);
  }, [seed]);

  const dayIsFull = useCallback<Store["dayIsFull"]>((doctorId, date) => {
    const schedule = seed.doctorSchedules.find((s) => s.doctorId === doctorId && s.isActive);
    if (!schedule) return false;
    const booked = seed.appointments
      .filter((a) => a.doctorId === doctorId && a.appointmentDate === date && a.status !== "CANCELLED")
      .map((a) => a.slotTime);
    const slots = buildSlots(schedule, date, booked);
    return slots.length > 0 && slots.every((s) => !s.available);
  }, [seed]);

  const alternativesFor = useCallback<Store["alternativesFor"]>(
    (serviceId, doctorId, fromDate) => alternativeDoctors(seed, serviceId, doctorId, fromDate),
    [seed],
  );

  const waitlist = useMemo(() => waitlistFor(seed), [seed]);

  const addToWaitlist = useCallback<Store["addToWaitlist"]>((input) => {
    const entry: WaitlistEntry = {
      id: `wl-${Date.now().toString(36)}`,
      patientNameAr: input.patientNameAr,
      patientPhone: input.patientPhone,
      serviceId: input.serviceId,
      doctorId: input.doctorId,
      date: input.date,
      addedAt: new Date().toISOString(),
      status: "WAITING",
      order: Math.max(0, ...((seed.waitlist ?? []) as WaitlistEntry[]).map((w) => w.order ?? 0)) + 1,
      preferredTime: input.preferredTime,
      contactStatus: "NEW",
    };
    setSeed((prev) => ({ ...prev, waitlist: [...((prev.waitlist ?? []) as WaitlistEntry[]), entry] }));
    notify(`تمت إضافة ${input.patientNameAr} إلى قائمة الانتظار`);
    return entry;
  }, [seed.waitlist, notify]);

  const promoteFromWaitlist = useCallback<Store["promoteFromWaitlist"]>((id) => {
    const entry = ((seed.waitlist ?? []) as WaitlistEntry[]).find((w) => w.id === id);
    if (!entry) return { ok: false, reason: "الطلب غير موجود" };
    const schedule = seed.doctorSchedules.find((s) => s.doctorId === entry.doctorId && s.isActive);
    const slot = nextFreeSlot(schedule, seed.appointments, entry.doctorId, entry.date);
    if (!slot) {
      notify("اليوم لسه مكتمل — مفيش موعد فاضي تنقلها عليه");
      return { ok: false, reason: "لا يوجد موعد فاضٍ في هذا اليوم" };
    }
    const service = seed.services.find((s) => s.id === entry.serviceId);
    const appointment: Appointment = {
      id: `apt-${Date.now().toString(36)}`,
      bookingCode: `CC-${Math.floor(80000 + Math.random() * 19999)}`,
      patientId: null,
      patientNameAr: entry.patientNameAr,
      patientPhone: entry.patientPhone,
      doctorId: entry.doctorId,
      serviceId: entry.serviceId,
      branchId: seed.doctors.find((d) => d.id === entry.doctorId)?.branchId ?? "br-mansoura",
      appointmentDate: entry.date,
      slotTime: slot,
      durationMinutes: service?.durationMinutes ?? 30,
      status: "CONFIRMED",
      source: "RECEPTION",
      notes: "",
    };
    setSeed((prev) => ({
      ...prev,
      appointments: [...prev.appointments, appointment],
      waitlist: ((prev.waitlist ?? []) as WaitlistEntry[]).map((w) => (w.id === id ? { ...w, status: "PLACED" as const } : w)),
    }));
    log({ action: "ADD", entity: "الموعد", entityName: `${appointment.bookingCode} — ${entry.patientNameAr}`, note: "من قائمة الانتظار" });
    notify(`تم تحويل ${entry.patientNameAr} إلى موعد`);
    return { ok: true };
  }, [seed, log, notify]);

  const setWaitlistContact = useCallback<Store["setWaitlistContact"]>((id, status) => {
    const label = { NEW: "منتظرة", CALLED: "تم الاتصال", REPLIED: "ردت", NO_ANSWER: "لم ترد" }[status];
    setSeed((prev) => ({
      ...prev,
      waitlist: ((prev.waitlist ?? []) as WaitlistEntry[]).map((w) => (w.id === id ? { ...w, contactStatus: status } : w)),
    }));
    const w = ((seed.waitlist ?? []) as WaitlistEntry[]).find((x) => x.id === id);
    log({ action: "EDIT", entity: "قائمة الانتظار", entityName: w?.patientNameAr ?? id, note: label });
    notify(`تم تحديث المتابعة: ${label}`);
  }, [seed.waitlist, log, notify]);

  const moveWaitlist = useCallback<Store["moveWaitlist"]>((id, dir) => {
    const list = waitlistFor(seed);
    const i = list.findIndex((w) => w.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    const a = list[i];
    const b = list[j];
    setSeed((prev) => ({
      ...prev,
      waitlist: ((prev.waitlist ?? []) as WaitlistEntry[]).map((w) =>
        w.id === a.id ? { ...w, order: b.order ?? j + 1 } : w.id === b.id ? { ...w, order: a.order ?? i + 1 } : w),
    }));
  }, [seed]);

  const removeFromWaitlist = useCallback<Store["removeFromWaitlist"]>((id) => {
    setSeed((prev) => ({
      ...prev,
      waitlist: ((prev.waitlist ?? []) as WaitlistEntry[]).map((w) => (w.id === id ? { ...w, status: "REMOVED" as const } : w)),
    }));
    notify("تم حذف الطلب من قائمة الانتظار");
  }, [notify]);

  const addReview = useCallback<Store["addReview"]>((input) => {
    const review = {
      id: `rev-${Date.now().toString(36)}`,
      doctorId: input.doctorId,
      serviceId: input.serviceId,
      patientId: input.patientId ?? (actor?.role === "PATIENT" ? actor.id : null),
      patientNameAr: input.patientNameAr,
      rating: input.rating,
      commentAr: input.commentAr,
      isVerified: true,
      at: new Date().toISOString(),
    };
    setSeed((prev) => ({ ...prev, reviews: [...((prev.reviews ?? []) as unknown[]), review] as Seed["reviews"] }));
    log({ action: "ADD", entity: "تقييم", entityName: input.patientNameAr, note: `${input.rating} من ٥` });
    notify("تم إرسال تقييمك — شكراً لك");
  }, [log, notify]);

  const setHomeCover = useCallback<Store["setHomeCover"]>((url) => {
    setSeed((prev) => ({ ...prev, homeCover: url ?? undefined }));
    log({ action: "EDIT", entity: "صور الصفحة", entityName: "صورة الغلاف", note: url ? "تغيير الصورة" : "حذف الصورة" });
    notify(url ? "تم تغيير صورة الغلاف" : "تم حذف صورة الغلاف");
  }, [log, notify]);

  const toggleRevenueHidden = useCallback<Store["toggleRevenueHidden"]>((date) => {
    const hidden = (seed.revenueHidden ?? []).includes(date);
    setSeed((prev) => {
      const list = prev.revenueHidden ?? [];
      return { ...prev, revenueHidden: hidden ? list.filter((d) => d !== date) : [...list, date] };
    });
    log({ action: "EDIT", entity: "إيراد اليوم", entityName: date, note: hidden ? "إظهار الإيراد" : "تصفية الحساب وإخفاء الإيراد" });
    notify(hidden ? "تم إظهار إيراد اليوم" : "تم إخفاء إيراد اليوم بعد تصفية الحساب");
  }, [seed.revenueHidden, log, notify]);

  const toggleClosedDay = useCallback<Store["toggleClosedDay"]>((date) => {
    setSeed((prev) => {
      const list = prev.closedDays ?? [];
      return { ...prev, closedDays: list.includes(date) ? list.filter((d) => d !== date) : [...list, date] };
    });
  }, []);

  const toggleHoliday = useCallback<Store["toggleHoliday"]>((date) => {
    setSeed((prev) => {
      const list = prev.holidays ?? [];
      return { ...prev, holidays: list.includes(date) ? list.filter((d) => d !== date) : [...list, date] };
    });
  }, []);

  const [viewMode, setViewModeState] = useState<ViewMode>(() => {
    try {
      const who = localStorage.getItem(ACTOR_KEY);
      const parsed = who ? JSON.parse(who) as { staffId?: string; patientId?: string; patient?: boolean } : null;
      const key = `candles.view.${parsed?.staffId ?? parsed?.patientId ?? (parsed?.patient ? "patient" : "guest")}`;
      const saved = localStorage.getItem(key);
      return saved === "week" || saved === "month" ? saved : "day";
    } catch { return "day"; }
  });
  const setViewMode = useCallback<Store["setViewMode"]>((mode) => {
    setViewModeState(mode);
    try {
      const who = localStorage.getItem(ACTOR_KEY);
      const parsed = who ? JSON.parse(who) as { staffId?: string; patientId?: string; patient?: boolean } : null;
      const key = `candles.view.${parsed?.staffId ?? parsed?.patientId ?? (parsed?.patient ? "patient" : "guest")}`;
      localStorage.setItem(key, mode);
    } catch {}
  }, []);


  // ---- Admin writes -------------------------------------------------------
  const nextId = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.floor(Math.random() * 90 + 10)}`;

  const addDepartment = useCallback<Store["addDepartment"]>((input) => {
    const id = nextId("dep");
    setSeed((prev) => ({
      ...prev,
      departments: [...prev.departments, {
        id, nameAr: input.nameAr, descriptionAr: input.descriptionAr,
        sortOrder: Math.max(0, ...prev.departments.map((d) => d.sortOrder)) + 1,
        isActive: true,
      } as Seed["departments"][number]],
    }));
    log({ action: "ADD", entity: "القسم", entityName: input.nameAr });
    notify(`تمت إضافة القسم: ${input.nameAr}`);
    return id;
  }, [notify]);

  const deleteDepartment = useCallback<Store["deleteDepartment"]>((id) => {
    const dept = seed.departments.find((d) => d.id === id);
    if (!dept) return { ok: false, reason: "القسم غير موجود" };
    const services = seed.services.filter((s) => s.departmentId === id).length;
    const doctors = seed.doctors.filter((d) => d.departmentId === id).length;
    if (services || doctors) {
      return { ok: false, reason: `لا يمكن حذف قسم فيه ${services} خدمات و${doctors} أطباء — انقلهم أو احذفهم الأول` };
    }
    setSeed((prev) => ({ ...prev, departments: prev.departments.filter((d) => d.id !== id) }));
    log({ action: "DELETE", entity: "القسم", entityName: dept.nameAr });
    notify(`تم حذف القسم: ${dept.nameAr}`);
    return { ok: true };
  }, [seed, notify]);

  const addService = useCallback<Store["addService"]>((input) => {
    const id = nextId("srv");
    setSeed((prev) => ({
      ...prev,
      services: [...prev.services, {
        id, departmentId: input.departmentId, nameAr: input.nameAr, descriptionAr: "",
        priceEgp: input.priceEgp, durationMinutes: input.durationMinutes,
        prepInstructionsAr: "", isActive: true,
      } as Seed["services"][number]],
    }));
    log({ action: "ADD", entity: "الخدمة", entityName: input.nameAr, note: `${input.priceEgp} ج.م` });
    notify(`تمت إضافة الخدمة: ${input.nameAr}`);
    return id;
  }, [notify]);

  const updateService = useCallback<Store["updateService"]>((id, patch) => {
    setSeed((prev) => ({
      ...prev,
      services: prev.services.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
    notify("تم حفظ الخدمة");
  }, [notify]);

  const deleteService = useCallback<Store["deleteService"]>((id) => {
    const used = seed.appointments.filter((a) => a.serviceId === id).length;
    if (used) return { ok: false, reason: `الخدمة مستخدمة في ${used} مواعيد — لا يمكن حذفها` };
    const svc = seed.services.find((s) => s.id === id);
    setSeed((prev) => ({ ...prev, services: prev.services.filter((s) => s.id !== id) }));
    log({ action: "DELETE", entity: "الخدمة", entityName: svc?.nameAr ?? id });
    notify(`تم حذف الخدمة: ${svc?.nameAr ?? ""}`);
    return { ok: true };
  }, [seed, notify]);

  const addDoctor = useCallback<Store["addDoctor"]>((input) => {
    const id = nextId("doc");
    setSeed((prev) => ({
      ...prev,
      doctors: [...prev.doctors, {
        id, fullNameAr: input.fullNameAr, titleAr: input.titleAr, bioAr: "",
        experienceYears: input.experienceYears, rating: 0, photoUrl: input.photoUrl ?? "",
        departmentId: input.departmentId, branchId: input.branchId, isActive: true,
      } as Seed["doctors"][number]],
    }));
    log({ action: "ADD", entity: "الطبيب", entityName: input.fullNameAr });
    notify(`تمت إضافة الطبيب: ${input.fullNameAr}`);
    return id;
  }, [notify]);

  const deleteDoctor = useCallback<Store["deleteDoctor"]>((id) => {
    const used = seed.appointments.filter((a) => a.doctorId === id).length;
    if (used) return { ok: false, reason: `الطبيب عنده ${used} مواعيد — لا يمكن حذفه` };
    const doc = seed.doctors.find((d) => d.id === id);
    setSeed((prev) => ({ ...prev, doctors: prev.doctors.filter((d) => d.id !== id) }));
    log({ action: "DELETE", entity: "الطبيب", entityName: doc?.fullNameAr ?? id });
    notify(`تم حذف الطبيب: ${doc?.fullNameAr ?? ""}`);
    return { ok: true };
  }, [seed, notify]);

  const addOffer = useCallback<Store["addOffer"]>((input) => {
    const id = nextId("off");
    setSeed((prev) => ({
      ...prev,
      offers: [...prev.offers, {
        id, titleAr: input.titleAr, descriptionAr: "", priceEgp: input.priceEgp,
        originalPriceEgp: input.originalPriceEgp, sessionsCount: input.sessionsCount,
        validUntil: input.validUntil, imageUrl: "", isActive: true,
        serviceId: input.serviceId ?? null, departmentId: input.departmentId ?? null,
      } as Seed["offers"][number]],
    }));
    log({ action: "ADD", entity: "الباقة", entityName: input.titleAr });
    notify(`تمت إضافة الباقة: ${input.titleAr}`);
    return id;
  }, [notify]);

  const deleteOffer = useCallback<Store["deleteOffer"]>((id) => {
    const used = seed.purchasedPackages.filter((p) => p.offerId === id).length;
    if (used) return { ok: false, reason: `الباقة متباعة لـ${used} حساب — لا يمكن حذفها` };
    const off = seed.offers.find((o) => o.id === id);
    setSeed((prev) => ({ ...prev, offers: prev.offers.filter((o) => o.id !== id) }));
    log({ action: "DELETE", entity: "الباقة", entityName: off?.titleAr ?? id });
    notify(`تم حذف الباقة: ${off?.titleAr ?? ""}`);
    return { ok: true };
  }, [seed, notify]);

  const updateOffer = useCallback<Store["updateOffer"]>((id, patch) => {
    setSeed((prev) => ({ ...prev, offers: prev.offers.map((o) => (o.id === id ? { ...o, ...patch } : o)) }));
    const o = seed.offers.find((x) => x.id === id);
    log({ action: "EDIT", entity: "الباقة", entityName: o?.titleAr ?? id });
    notify("تم حفظ الباقة");
  }, [seed, log, notify]);

  const addPatient = useCallback<Store["addPatient"]>((input) => {
    const id = nextId("pat");
    setSeed((prev) => ({
      ...prev,
      patients: [...prev.patients, {
        id, fullNameAr: input.fullNameAr, phone: input.phone, age: undefined, preferredBranchId: undefined,
      } as Seed["patients"][number]],
    }));
    log({ action: "ADD", entity: "حساب", entityName: input.fullNameAr });
    notify(`تمت إضافة الحساب: ${input.fullNameAr}`);
    return id;
  }, [notify]);

  const registerPatient = useCallback<Store["registerPatient"]>((input) => {
    const name = input.fullNameAr.trim();
    const phone = input.phone.trim();
    if (name.length < 3) return { ok: false, error: "اكتبي الاسم بالكامل" };
    if (phone.replace(/\D/g, "").length < 10) return { ok: false, error: "رقم الموبايل مش كامل" };
    if (input.password.length < 6) return { ok: false, error: "كلمة المرور ٦ حروف على الأقل" };
    if (patientAccount(seed, phone)) return { ok: false, error: "الرقم ده مسجّل بالفعل — سجّلي الدخول" };
    const id = nextId("pat");
    const account = { id, fullNameAr: name, phone, age: input.age, passwordHash: sha256Hex(input.password) };
    setSeed((prev) => ({ ...prev, patients: [...prev.patients, account as Seed["patients"][number]] }));
    setActor({ id, role: "PATIENT", displayNameAr: name });
    try { localStorage.setItem(ACTOR_KEY, JSON.stringify({ patientId: id })); } catch {}
    log({ action: "ADD", entity: "حساب", entityName: name });
    return { ok: true };
  }, [seed, log]);

  const deletePatient = useCallback<Store["deletePatient"]>((id) => {
    const used = seed.appointments.filter((a) => a.patientId === id).length;
    if (used) return { ok: false, reason: `عندها ${used} مواعيد — لا يمكن حذفها` };
    const pat = seed.patients.find((p) => p.id === id);
    setSeed((prev) => ({ ...prev, patients: prev.patients.filter((p) => p.id !== id) }));
    log({ action: "DELETE", entity: "حساب", entityName: pat?.fullNameAr ?? id });
    notify(`تم حذف الحساب: ${pat?.fullNameAr ?? ""}`);
    return { ok: true };
  }, [seed, notify]);

  const updateAppointment = useCallback<Store["updateAppointment"]>((id, patch) => {
    const current = seed.appointments.find((x) => x.id === id);
    const doctorId = patch.doctorId ?? current?.doctorId ?? "";
    const date = patch.appointmentDate ?? current?.appointmentDate ?? "";
    const slotTime = patch.slotTime ?? current?.slotTime ?? "";
    /* A doctor may edit her own bookings only; admin and secretary keep everything. */
    if (actor?.role === "DOCTOR") {
      if (!current || current.doctorId !== actor.doctorId || !canDo("appointments.editOwn")) {
        notify("يمكنك تعديل مواعيدك أنت فقط");
        return { ok: false, reason: "ليس من مواعيدك" };
      }
    }
    if (current && slotTaken(doctorId, date, slotTime, id)) {
      notify("الوقت ده اتحجز بالفعل — اختار وقت تاني");
      return { ok: false, reason: "الوقت الجديد محجوز لموعد تاني" };
    }
    setSeed((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
    const a = seed.appointments.find((x) => x.id === id);
    log({ action: "EDIT", entity: "الموعد", entityName: patch.bookingCode ?? a?.bookingCode ?? id, note: patch.slotTime && a ? `${toArabicTime(a.slotTime)} → ${toArabicTime(patch.slotTime)}` : undefined });
    notify("تم حفظ الموعد");
    return { ok: true };
  }, [seed, log, notify]);

  const bookByStaff = useCallback<Store["bookByStaff"]>((input) => {
    if (slotTaken(input.doctorId, input.date, input.slotTime)) {
      notify("الوقت ده اتحجز بالفعل — اختار وقت تاني");
      return null;
    }
    const service = seed.services.find((s) => s.id === input.serviceId)!;
    /* حجز الاستقبال بيرتبط بحساب صاحبه لو رقمه مسجّل، ولو مش مسجّل بيتعمل حساب بالاسم والرقم. */
    const key = phoneKey(input.patientPhone);
    let patient = key ? seed.patients.find((p) => phoneKey(p.phone) === key) : undefined;
    if (!patient && key) {
      patient = { id: `pat-${Date.now().toString(36)}`, fullNameAr: input.patientNameAr.trim(), phone: input.patientPhone.trim() };
      setSeed((prev) => ({ ...prev, patients: [...prev.patients, patient!] }));
    }
    const appointment: Appointment = {
      id: `apt-${Date.now().toString(36)}`,
      bookingCode: `CC-${Math.floor(80000 + Math.random() * 19999)}`,
      patientId: patient?.id ?? null,
      patientNameAr: input.patientNameAr,
      patientPhone: input.patientPhone,
      doctorId: input.doctorId,
      serviceId: input.serviceId,
      branchId: seed.doctors.find((d) => d.id === input.doctorId)?.branchId ?? "br-mansoura",
      appointmentDate: input.date,
      slotTime: input.slotTime,
      durationMinutes: service.durationMinutes,
      priceEgp: service.priceEgp,
      status: "CONFIRMED",
      source: "RECEPTION",
      notes: "",
    };
    setSeed((prev) => ({ ...prev, appointments: [...prev.appointments, appointment] }));
    log({ action: "ADD", entity: "الموعد", entityName: `${appointment.bookingCode} — ${input.patientNameAr}` });
    notify(`تم حجز موعد لـ${input.patientNameAr}`);
    return appointment;
  }, [seed, log, notify]);

  const deleteAppointment = useCallback<Store["deleteAppointment"]>((id) => {
    const gone = seed.appointments.find((a) => a.id === id);
    setSeed((prev) => ({ ...prev, appointments: prev.appointments.filter((a) => a.id !== id) }));
    log({ action: "DELETE", entity: "الموعد", entityName: gone ? `${gone.bookingCode} — ${gone.patientNameAr}` : id });
    notify("تم حذف الموعد");
  }, [notify]);


  // ---- remaining admin writes --------------------------------------------
  const updateDepartment = useCallback<Store["updateDepartment"]>((id, patch) => {
    setSeed((prev) => ({ ...prev, departments: prev.departments.map((d) => (d.id === id ? { ...d, ...patch } : d)) }));
    const d = seed.departments.find((x) => x.id === id);
    log({ action: "EDIT", entity: "القسم", entityName: patch.nameAr ?? d?.nameAr ?? id });
    notify("تم حفظ القسم");
  }, [seed, log, notify]);

  const updateDoctor = useCallback<Store["updateDoctor"]>((id, patch) => {
    setSeed((prev) => ({ ...prev, doctors: prev.doctors.map((d) => (d.id === id ? { ...d, ...patch } : d)) }));
    const d = seed.doctors.find((x) => x.id === id);
    log({ action: "EDIT", entity: "الطبيب", entityName: d?.fullNameAr ?? id });
    notify("تم حفظ بيانات الطبيب");
  }, [seed, log, notify]);

  const addStaff = useCallback<Store["addStaff"]>((input) => {
    const wanted = input.username.trim().toLowerCase();
    if (seed.staff.some((s) => s.username.trim().toLowerCase() === wanted)) {
      notify("اسم المستخدم ده مستعمل بالفعل — اختار اسم تاني");
      return "";
    }
    const id = nextId("stf");
    setSeed((prev) => ({
      ...prev,
      staff: [...prev.staff, {
        id, fullNameAr: input.fullNameAr, role: input.role, phone: input.phone,
        username: input.username.trim(), passwordHash: sha256Hex(input.password), passwordPlain: input.password,
        doctorId: input.doctorId ?? null,
        branchId: input.branchId, isActive: true,
      } as Seed["staff"][number]],
    }));
    log({ action: "ADD", entity: "موظف", entityName: input.fullNameAr });
    notify(`تمت إضافة ${input.fullNameAr}`);
    return id;
  }, [seed, log, notify]);

  const updateStaff = useCallback<Store["updateStaff"]>((id, patch) => {
    setSeed((prev) => ({ ...prev, staff: prev.staff.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));
    const s = seed.staff.find((x) => x.id === id);
    log({ action: "EDIT", entity: "موظف", entityName: s?.fullNameAr ?? id });
    notify("تم حفظ بيانات الموظف");
  }, [seed, log, notify]);

  const deleteStaff = useCallback<Store["deleteStaff"]>((id) => {
    const s = seed.staff.find((x) => x.id === id);
    if (!s) return { ok: false, reason: "الموظف غير موجود" };
    if (s.role === "ADMIN") {
      setSeed((prev) => ({ ...prev, staff: prev.staff.map((x) => (x.id === id ? { ...x, isActive: false } : x)) }));
      log({ action: "ARCHIVE", entity: "موظف", entityName: s.fullNameAr, note: "حساب مدير — تم تعطيله بدل حذفه" });
      return { ok: true };
    }
    setSeed((prev) => ({ ...prev, staff: prev.staff.filter((x) => x.id !== id) }));
    log({ action: "DELETE", entity: "موظف", entityName: s.fullNameAr });
    return { ok: true };
  }, [seed, log]);

  const updatePatient = useCallback<Store["updatePatient"]>((id, patch) => {
    setSeed((prev) => ({ ...prev, patients: prev.patients.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
    const p = seed.patients.find((x) => x.id === id);
    log({ action: "EDIT", entity: "حساب", entityName: p?.fullNameAr ?? id });
    notify("تم حفظ بيانات الحساب");
  }, [seed, log, notify]);

  const upsertSchedule = useCallback<Store["upsertSchedule"]>((doctorId, patch) => {
    setSeed((prev) => {
      const existing = prev.doctorSchedules.find((s) => s.doctorId === doctorId);
      if (existing) {
        return { ...prev, doctorSchedules: prev.doctorSchedules.map((s) => (s.doctorId === doctorId ? { ...s, ...patch } : s)) };
      }
      const doc = prev.doctors.find((d) => d.id === doctorId);
      return {
        ...prev,
        doctorSchedules: [...prev.doctorSchedules, {
          id: `sch-${doctorId}`, doctorId, branchId: doc?.branchId ?? "br-mansoura",
          workingDays: patch.workingDays ?? "0,2,4,6", startTime: patch.startTime ?? "12:00",
          endTime: patch.endTime ?? "20:00", breakStart: patch.breakStart ?? "16:00",
          breakEnd: patch.breakEnd ?? "17:00", slotDurationMinutes: patch.slotDurationMinutes ?? 30,
          isActive: patch.isActive ?? true,
        } as Seed["doctorSchedules"][number]],
      };
    });
    notify("تم حفظ جدول الطبيب");
  }, [notify]);

  const doctorServicesFor = useCallback<Store["doctorServicesFor"]>((doctorId) =>
    seed.doctorServices.filter((x) => x.doctorId === doctorId).map((x) => x.serviceId), [seed]);

  const setDoctorServices = useCallback<Store["setDoctorServices"]>((doctorId, serviceIds) => {
    setSeed((prev) => ({
      ...prev,
      doctorServices: [
        ...prev.doctorServices.filter((x) => x.doctorId !== doctorId),
        ...serviceIds.map((serviceId) => ({ doctorId, serviceId })),
      ],
    }));
    notify("تم حفظ خدمات الطبيب");
  }, [notify]);


  // ---- Demo vs the clinic's own database --------------------------------
  const exportBackup = useCallback(() => JSON.stringify({
    exportedAt: new Date().toISOString(),
    schema: "candles-appointments",
    version: 1,
    seed,
    audit,
  }, null, 2), [seed, audit]);

  const startCleanDatabase = useCallback(() => {
    const manager = seed.staff.find((s) => s.role === "ADMIN" && s.isActive) ?? seed.staff[0];
    const clean: Seed = {
      ...seed,
      departments: [],
      services: [],
      doctors: [],
      doctorSchedules: [],
      doctorServices: [],
      appointments: [],
      patients: [],
      familyMembers: [],
      offers: [],
      purchasedPackages: [],
      reviews: [],
      articles: [],
      whatsappTemplates: [],
      staff: manager ? [{ ...manager, isActive: true }] : [],
    } as Seed;
    setSeed(clean);
    setAudit([]);
    setMode("live");
    writeSeed(clean);
    try {
      localStorage.setItem(MODE_KEY, "live");
      localStorage.setItem(AUDIT_KEY, "[]");
    } catch {}
    notify("تم بدء قاعدة بيانات جديدة — الحساب الوحيد الموجود هو حسابك");
  }, [seed, notify]);

  const updateSettings = useCallback<Store["updateSettings"]>((patch) => {
    setSeed((prev) => ({ ...prev, settings: { ...settingsOf(prev), ...patch } }));
    notify("تم حفظ الإعدادات");
  }, [notify]);

  const addBranch = useCallback<Store["addBranch"]>((input) => {
    const id = nextId("br");
    setSeed((prev) => ({
      ...prev,
      branches: [...prev.branches, {
        id, nameAr: input.nameAr, addressAr: input.addressAr, phone: input.phone,
        workingHoursAr: input.workingHoursAr, isActive: true,
      } as Seed["branches"][number]],
    }));
    log({ action: "ADD", entity: "الفرع", entityName: input.nameAr });
    notify(`تمت إضافة الفرع: ${input.nameAr}`);
    return id;
  }, [log, notify]);

  const updateBranch = useCallback<Store["updateBranch"]>((id, patch) => {
    setSeed((prev) => ({ ...prev, branches: prev.branches.map((b) => (b.id === id ? { ...b, ...patch } : b)) }));
    const b = seed.branches.find((x) => x.id === id);
    log({ action: "EDIT", entity: "الفرع", entityName: patch.nameAr ?? b?.nameAr ?? id });
    notify("تم حفظ الفرع");
  }, [seed, log, notify]);

  const deleteBranch = useCallback<Store["deleteBranch"]>((id) => {
    const doctors = seed.doctors.filter((d) => d.branchId === id).length;
    const appointments = seed.appointments.filter((a) => a.branchId === id).length;
    const staff = seed.staff.filter((s) => s.branchId === id).length;
    if (doctors || appointments || staff) {
      return { ok: false, reason: `الفرع عليه ${doctors} أطباء و${staff} حسابات و${appointments} مواعيد — انقلهم الأول.` };
    }
    const b = seed.branches.find((x) => x.id === id);
    setSeed((prev) => ({ ...prev, branches: prev.branches.filter((x) => x.id !== id) }));
    log({ action: "DELETE", entity: "الفرع", entityName: b?.nameAr ?? id });
    notify(`تم حذف الفرع: ${b?.nameAr ?? ""}`);
    return { ok: true };
  }, [seed, log, notify]);

  const clearBrowserData = useCallback(() => {
    try {
      Object.keys(localStorage).filter((k) => k.startsWith("candles.")).forEach((k) => localStorage.removeItem(k));
    } catch {}
    window.location.reload();
  }, []);

  const value = useMemo<Store>(() => ({
    rules: effectiveRules,
    seed,
    actor,
    theme,
    signIn,
    signInAsPatient,
    registerPatient,
    setStaffPassword, setPatientPassword,
    logout,
    setTheme,
    can: canDo,
    appointmentsFor,
    book,
    buyPackage,
    addFamilyMember, removeFamilyMember,
    setStatus,
    toggleDepartment,
    moveDepartment,
    renameDepartment,
    moveService,
    slotsFor, dayIsFull, alternativesFor, waitlist, addToWaitlist, setWaitlistContact, moveWaitlist, promoteFromWaitlist, removeFromWaitlist,
    toggleClosedDay, toggleHoliday, toggleRevenueHidden, setHomeCover, addReview, viewMode, setViewMode,
    doctorSchedule: (doctorId) => seed.doctorSchedules.find((s) => s.doctorId === doctorId && s.isActive),
    serviceName: (serviceId) => seed.services.find((s) => s.id === serviceId)?.nameAr ?? "",
    price: (serviceId) => servicePrice(seed, serviceId),
    appointmentPrice: (a) => a.priceEgp ?? servicePrice(seed, a.serviceId),
    appointmentRevenue: (a) => a.packageSessionValue ?? a.priceEgp ?? servicePrice(seed, a.serviceId),
    doctorName: (doctorId) => seed.doctors.find((d) => d.id === doctorId)?.fullNameAr ?? "",
    statusLabel: (status) => STATUS_LABEL_AR[status] ?? status,
    toast,
    notify,
    cloud: { connected: false, label: "السحابة غير متصلة — البيانات محفوظة على هذا الجهاز" },
    addDepartment, deleteDepartment, addService, updateService, deleteService, updateAppointment, bookByStaff,
    addDoctor, deleteDoctor, addOffer, deleteOffer, updateOffer, addPatient, deletePatient, deleteAppointment,
    audit, notices, unreadNotices, markNoticesRead, whatsappMessage, templates: seed.whatsappTemplates,
    stock, lowStock, useStock, restock,
    updateDepartment, updateDoctor, addStaff, updateStaff, deleteStaff, updatePatient, setStaffPermissions, setStaffRight, setStaffRights, copyStaffPermissions, setStaffActive, canAction: canActionFor,
    upsertSchedule, doctorServicesFor, setDoctorServices,
    mode, exportBackup, startCleanDatabase, clearBrowserData,
    settings, updateSettings, addBranch, updateBranch, deleteBranch,
    resetLocalData: () => {
      const fresh = freshBundle();
      setSeed(fresh);
      writeSeed(fresh);
      notify("تم استرجاع بيانات العرض");
    },
  }), [effectiveRules, settings, updateSettings, addBranch, updateBranch, deleteBranch, seed, actor, theme, signIn, signInAsPatient, setStaffPassword, setPatientPassword, logout, setTheme, canDo, appointmentsFor, book, buyPackage, addFamilyMember, removeFamilyMember, setStatus,
    dayIsFull, alternativesFor, waitlist, addToWaitlist, promoteFromWaitlist, removeFromWaitlist, toggleClosedDay, toggleHoliday, viewMode, setViewMode,
       toggleDepartment, moveDepartment, renameDepartment, moveService, slotsFor, toast, notify,
       addDepartment, deleteDepartment, addService, updateService, deleteService, updateAppointment, bookByStaff, addDoctor,
       deleteDoctor, addOffer, deleteOffer, updateOffer, addPatient, deletePatient, deleteAppointment,
       audit, notices, unreadNotices, markNoticesRead, whatsappMessage, seed.whatsappTemplates,
    updateDepartment, updateDoctor, addStaff, updateStaff, deleteStaff, updatePatient, setStaffPermissions, setStaffRight, setStaffRights, copyStaffPermissions, setStaffActive, canActionFor,
       upsertSchedule, doctorServicesFor, setDoctorServices, mode, exportBackup, startCleanDatabase, clearBrowserData]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore outside StoreProvider");
  return ctx;
}

export { toArabicTime };
