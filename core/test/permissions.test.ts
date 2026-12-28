import { test } from "node:test";
import assert from "node:assert/strict";
import { loadSeed, loadRules } from "../src/seed";
import { can, canSeeAccounts, canSeeMoney, canSeeReports, canSeeVisitPrice, PermissionError, visibleAppointments } from "../src/permissions";
import { doctorDay, queueDay } from "../src/views";
import type { Actor } from "../src/types";

const seed = loadSeed();
loadRules();   // configures the pure modules from shared/rules.json
const DAY = loadRules().demoDay;

const admin: Actor = { id: "stf-admin", role: "ADMIN" };
const secretary: Actor = { id: "stf-sec", role: "SECRETARY", branchId: "br-mansoura" };
const doctor: Actor = { id: "stf-doc", role: "DOCTOR", doctorId: "doc-omar" };

test("a doctor sees his own appointments only", () => {
  const rows = doctorDay(seed, doctor, DAY);
  assert.equal(rows.length, 9);
  const mine = seed.appointments.filter((a) => a.doctorId === "doc-omar" && a.appointmentDate === DAY);
  assert.deepEqual(rows.map((r) => r.id).sort(), mine.map((a) => a.id).sort());
  for (const other of seed.appointments.filter((a) => a.doctorId !== "doc-omar")) {
    assert.ok(!rows.some((r) => r.id === other.id), "colleague appointment must not appear");
  }
});

test("a doctor row carries no money at all", () => {
  for (const row of doctorDay(seed, doctor, DAY)) {
    const keys = Object.keys(row);
    assert.ok(!keys.some((k) => /price|money|revenue|total|amount/i.test(k)), `doctor row leaks ${keys.join(",")}`);
    assert.ok(!JSON.stringify(row).includes("ج.م"), "doctor row must not print a currency");
  }
});

test("admin sees every doctor, the secretary every doctor in her own branch", () => {
  assert.equal(doctorDay(seed, admin, DAY).length, 18);
  assert.equal(queueDay(seed, secretary, DAY).length, 12);
  const newCairo: Actor = { id: "stf-sec", role: "SECRETARY", branchId: "br-newcairo" };
  assert.equal(queueDay(seed, newCairo, DAY).length, 6);
});

test("the secretary queue carries the visit price only", () => {
  const rows = queueDay(seed, secretary, DAY);
  const sample = rows.find((r) => r.id === "apt-03");
  assert.ok(sample);
  assert.equal(sample.priceEgp, 400);
  assert.ok(!Object.keys(sample).some((k) => /revenue|profit|report|account/i.test(k)));
});

test("accounts and financial reports are admin-only", () => {
  assert.equal(canSeeAccounts("ADMIN"), true);
  assert.equal(canSeeAccounts("SECRETARY"), false);
  assert.equal(canSeeReports("ADMIN"), true);
  assert.equal(canSeeReports("SECRETARY"), false);
  assert.equal(canSeeMoney("DOCTOR"), false);
  assert.equal(canSeeVisitPrice("DOCTOR"), false);
  assert.equal(can(doctor, "money.view"), false);
  assert.equal(can(secretary, "money.reports"), false);
  assert.equal(can(admin, "accounts.view"), true);
});

test("hidden, not permission-denied: no doctor or secretary navigation entry for reports", () => {
  const rules = loadRules();
  assert.ok(!rules.permissions.DOCTOR.some((c) => c.includes("reports") || c.includes("accounts")));
  assert.ok(!rules.permissions.SECRETARY.some((c) => c.includes("reports") || c.includes("accounts")));
});

test("a doctor actor without a doctorId is rejected instead of seeing everything", () => {
  assert.throws(() => visibleAppointments({ id: "x", role: "DOCTOR" }, seed.appointments), PermissionError);
});
