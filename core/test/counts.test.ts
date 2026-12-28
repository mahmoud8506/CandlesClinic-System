import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { loadSeed } from "../src/seed";
import { buildSlots } from "../src/slots";
import type { AppointmentStatus } from "../src/types";

// Every surface (dashboard, appointments page, doctor portal, secretary queue, reports)
// derives its numbers from the seed, so the seed is where the counts must be pinned.
// If the demo day changes, update shared/conformance/counts.json in the same commit.
const counts = JSON.parse(
  readFileSync(join(__dirname, "..", "..", "..", "shared", "conformance", "counts.json"), "utf8"),
);
const seed = loadSeed();
const day = counts.demoDay as string;
const today = seed.appointments.filter((a) => a.appointmentDate === day);

const tally = (values: string[]) =>
  values.reduce<Record<string, number>>((acc, v) => ({ ...acc, [v]: (acc[v] ?? 0) + 1 }), {});

test("demo-day appointment counts match the conformance fixture", () => {
  assert.equal(seed.appointments.length, counts.appointmentsTotal);
  assert.equal(today.length, counts.demoDayAppointments);
});

test("counts by branch, doctor and status match the fixture", () => {
  assert.deepEqual(tally(today.map((a) => a.branchId)), counts.byBranch);
  assert.deepEqual(tally(today.map((a) => a.doctorId)), counts.byDoctor);
  for (const [status, expected] of Object.entries(counts.byStatusDemoDay as Record<string, number>)) {
    assert.equal(today.filter((a) => a.status === (status as AppointmentStatus)).length, expected, `status ${status}`);
  }
  for (const [status, expected] of Object.entries(counts.byStatusAll as Record<string, number>)) {
    assert.equal(seed.appointments.filter((a) => a.status === (status as AppointmentStatus)).length, expected, `all ${status}`);
  }
});

test("the doctor's slot numbers agree with his appointments", () => {
  const schedule = seed.doctorSchedules.find((s) => s.doctorId === "doc-omar" && s.isActive)!;
  const booked = today.filter((a) => a.doctorId === "doc-omar" && a.status !== "CANCELLED").map((a) => a.slotTime);
  const slots = buildSlots(schedule, day, booked);
  assert.equal(slots.length, counts.docOmarSlots.total);
  assert.equal(slots.filter((s) => s.available).length, counts.docOmarSlots.free);
  assert.equal(slots.filter((s) => !s.available).length, counts.docOmarSlots.booked);
});
