import { rules } from "./rules";
import type { ActionRight, Actor, Appointment, CapabilityRights, Role } from "./types";

export class PermissionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PermissionError";
  }
}

/** What an account is allowed to do inside one capability when nothing was set for it. */
export function defaultRights(allowed: boolean): CapabilityRights {
  return allowed
    ? { view: true, add: true, edit: true, delete: true, hide: false }
    : { view: false, add: false, edit: false, delete: false, hide: false };
}

/** The rights of one capability for this account: its own if set, else what its role allows. */
export function rightsOf(actor: Actor, capability: string): CapabilityRights {
  const own = actor.rights?.[capability];
  if (own) return own;
  const list = actor.permissions ?? rules().permissions[actor.role] ?? [];
  return defaultRights(list.includes(capability));
}

/** A capability counts as granted when it carries at least one working action. */
export function can(actor: Actor, capability: string): boolean {
  const r = rightsOf(actor, capability);
  return Boolean(r.view || r.add || r.edit || r.delete);
}

/** Action-level gate: عرض / إضافة / تعديل / حذف / إخفاء. */
export function canAction(actor: Actor, capability: string, action: ActionRight): boolean {
  return Boolean(rightsOf(actor, capability)[action]);
}

/** What an account starts from before the manager edits it: its role's capabilities. */
export function roleCapabilities(role: Role): string[] {
  return [...(rules().permissions[role] ?? [])];
}

export function assertCan(actor: Actor, capability: string): void {
  if (!can(actor, capability)) {
    throw new PermissionError(`${actor.role} cannot ${capability}`);
  }
}

/** Admin sees every price and every money screen; the secretary only the visit price. */
export function canSeeVisitPrice(role: Role): boolean {
  return rules().money.seeVisitPrice.includes(role);
}

/** Accounts, revenue and financial reports are admin-only. */
export function canSeeAccounts(role: Role): boolean {
  return rules().money.seeAccounts.includes(role);
}

export function canSeeReports(role: Role): boolean {
  return rules().money.seeReports.includes(role);
}

/** A doctor never sees money — not on his appointments, not as a total. */
export function canSeeMoney(role: Role): boolean {
  return role === "ADMIN" || role === "SECRETARY";
}

/**
 * The single scoping rule: a doctor sees his own appointments only.
 * Admin and secretary see every doctor.
 */
export function visibleAppointments(actor: Actor, all: Appointment[]): Appointment[] {
  if (actor.role === "DOCTOR") {
    if (!actor.doctorId) throw new PermissionError("doctor actor without doctorId");
    return all.filter((a) => a.doctorId === actor.doctorId);
  }
  if (actor.role === "PATIENT") {
    return all.filter((a) => a.patientId === actor.id);
  }
  assertCan(actor, "appointments.viewAll");
  // The secretary runs one branch: she sees every doctor there, not the other branch.
  if (actor.role === "SECRETARY" && actor.branchId) {
    return all.filter((a) => a.branchId === actor.branchId);
  }
  return all;
}
