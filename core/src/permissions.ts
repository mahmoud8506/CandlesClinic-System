import { loadRules } from "./seed";
import type { Actor, Appointment, Role } from "./types";

export class PermissionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PermissionError";
  }
}

export function can(actor: Actor, capability: string): boolean {
  const rules = loadRules();
  return (rules.permissions[actor.role] ?? []).includes(capability);
}

export function assertCan(actor: Actor, capability: string): void {
  if (!can(actor, capability)) {
    throw new PermissionError(`${actor.role} cannot ${capability}`);
  }
}

/** Admin sees every price and every money screen; the secretary only the visit price. */
export function canSeeVisitPrice(role: Role): boolean {
  return loadRules().money.seeVisitPrice.includes(role);
}

/** Accounts, revenue and financial reports are admin-only. */
export function canSeeAccounts(role: Role): boolean {
  return loadRules().money.seeAccounts.includes(role);
}

export function canSeeReports(role: Role): boolean {
  return loadRules().money.seeReports.includes(role);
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
