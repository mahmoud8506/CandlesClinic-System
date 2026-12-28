import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import rulesJson from "../../shared/rules.json";
import seedJson from "../../shared/seed.json";
import {
  configure, can, servicePrice, toArabicTime, buildSlots, STATUS_LABEL_AR,
  type Appointment, type AppointmentStatus, type ClinicRules, type Seed, type Role,
} from "../../core/src";
import { applyTheme } from "./theme";

const rules = rulesJson as unknown as ClinicRules;
configure({ rules });

export interface Actor { id: string; role: Role; doctorId?: string; branchId?: string; displayNameAr: string }

export const ACTORS: Record<Role, Actor> = {
  PATIENT: { id: "pat-demo", role: "PATIENT", displayNameAr: "مريم أحمد" },
  SECRETARY: { id: "stf-sec", role: "SECRETARY", branchId: "br-mansoura", displayNameAr: "سكرتيرة فرع المنصورة" },
  DOCTOR: { id: "stf-doc", role: "DOCTOR", doctorId: "doc-omar", displayNameAr: "د. رانيا أحمد" },
  ADMIN: { id: "stf-admin", role: "ADMIN", displayNameAr: "مدير النظام" },
};

interface Store {
  rules: ClinicRules;
  seed: Seed;
  actor: Actor | null;
  theme: string;
  login: (role: Role) => void;
  logout: () => void;
  setTheme: (id: string) => void;
  can: (capability: string) => boolean;
  appointmentsFor: (opts?: { date?: string; doctorId?: string; branchId?: string }) => Appointment[];
  book: (input: { serviceId: string; doctorId: string; date: string; slotTime: string; patientNameAr: string; patientPhone: string }) => Appointment;
  setStatus: (id: string, status: AppointmentStatus) => void;
  toggleDepartment: (id: string) => void;
  moveDepartment: (id: string, dir: -1 | 1) => void;
  renameDepartment: (id: string, nameAr: string) => void;
  moveService: (serviceId: string, departmentId: string) => void;
  slotsFor: (doctorId: string, date: string) => { slotTime: string; available: boolean }[];
  doctorSchedule: (doctorId: string) => Seed["doctorSchedules"][number] | undefined;
  serviceName: (serviceId: string) => string;
  price: (serviceId: string) => number;
  doctorName: (doctorId: string) => string;
  statusLabel: (status: AppointmentStatus) => string;
  toast: string | null;
  notify: (message: string) => void;
  cloud: { connected: boolean; label: string };
  resetLocalData: () => void;
}

const StoreContext = createContext<Store | null>(null);

const THEME_KEY = "candles.theme";
// Every change is written to this device so a booking or a status change survives
// a restart with no server and no Turso credentials. When Turso is configured the
// same seed syncs across devices; until then this is the source of truth per device.
const SEED_KEY = "candles.seed.v1";
const ACTOR_KEY = "candles.actor.v1";

function loadSeedLocal(): Seed {
  try {
    const raw = localStorage.getItem(SEED_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Seed;
      if (parsed && Array.isArray(parsed.appointments) && parsed.appointments.length > 0) return parsed;
    }
  } catch {}
  return structuredClone(seedJson as unknown as Seed);
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [seed, setSeed] = useState<Seed>(loadSeedLocal);
  const [actor, setActor] = useState<Actor | null>(() => {
    try {
      const raw = localStorage.getItem(ACTOR_KEY);
      if (!raw) return null;
      const saved = JSON.parse(raw) as { role?: Role };
      return saved.role && ACTORS[saved.role] ? ACTORS[saved.role] : null;
    } catch { return null; }
  });
  const [theme, setThemeState] = useState<string>(() => localStorage.getItem(THEME_KEY) ?? "base");
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => { applyTheme(theme); }, [theme]);

  useEffect(() => {
    try { localStorage.setItem(SEED_KEY, JSON.stringify(seed)); } catch {}
  }, [seed]);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 2600);
  }, []);

  const setTheme = useCallback((id: string) => {
    setThemeState(id);
    localStorage.setItem(THEME_KEY, id);
    notify(`تم تطبيق الثيم: ${rules.themes.find((t) => t.id === id)?.nameAr ?? id}`);
  }, [notify]);

  const login = useCallback((role: Role) => {
    setActor(ACTORS[role]);
    try { localStorage.setItem(ACTOR_KEY, JSON.stringify({ role })); } catch {}
  }, []);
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

  const book = useCallback<Store["book"]>((input) => {
    const service = seed.services.find((s) => s.id === input.serviceId)!;
    const appointment: Appointment = {
      id: `apt-${Date.now().toString(36)}`,
      bookingCode: `CC-${Math.floor(80000 + Math.random() * 19999)}`,
      patientId: actor?.role === "PATIENT" ? actor.id : null,
      patientNameAr: input.patientNameAr,
      patientPhone: input.patientPhone,
      doctorId: input.doctorId,
      serviceId: input.serviceId,
      branchId: seed.doctors.find((d) => d.id === input.doctorId)?.branchId ?? "br-mansoura",
      appointmentDate: input.date,
      slotTime: input.slotTime,
      durationMinutes: service.durationMinutes,
      status: "CONFIRMED",
      source: "WEB",
      notes: "",
    };
    setSeed((prev) => ({ ...prev, appointments: [...prev.appointments, appointment] }));
    return appointment;
  }, [actor, seed]);

  const setStatus = useCallback((id: string, status: AppointmentStatus) => {
    setSeed((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) => (a.id === id ? { ...a, status } : a)),
    }));
  }, []);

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

  const value = useMemo<Store>(() => ({
    rules,
    seed,
    actor,
    theme,
    login,
    logout,
    setTheme,
    can: canDo,
    appointmentsFor,
    book,
    setStatus,
    toggleDepartment,
    moveDepartment,
    renameDepartment,
    moveService,
    slotsFor,
    doctorSchedule: (doctorId) => seed.doctorSchedules.find((s) => s.doctorId === doctorId && s.isActive),
    serviceName: (serviceId) => seed.services.find((s) => s.id === serviceId)?.nameAr ?? "",
    price: (serviceId) => servicePrice(seed, serviceId),
    doctorName: (doctorId) => seed.doctors.find((d) => d.id === doctorId)?.fullNameAr ?? "",
    statusLabel: (status) => STATUS_LABEL_AR[status] ?? status,
    toast,
    notify,
    cloud: { connected: false, label: "السحابة غير متصلة — البيانات محفوظة على هذا الجهاز" },
    resetLocalData: () => {
      const fresh = structuredClone(seedJson as unknown as Seed);
      setSeed(fresh);
      try { localStorage.setItem(SEED_KEY, JSON.stringify(fresh)); } catch {}
      notify("تم استرجاع بيانات العرض");
    },
  }), [seed, actor, theme, login, logout, setTheme, canDo, appointmentsFor, book, setStatus,
       toggleDepartment, moveDepartment, renameDepartment, moveService, slotsFor, toast, notify]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore outside StoreProvider");
  return ctx;
}

export { toArabicTime };
