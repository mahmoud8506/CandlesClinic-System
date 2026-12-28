import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "fs";
import { join } from "path";
import { buildSlots, countSlots } from "../src/slots";
import { loadSeed, loadRules, SHARED_DIR } from "../src/seed";
import type { DoctorSchedule } from "../src/types";

const seed = loadSeed();
loadRules();   // configures the pure modules from shared/rules.json
const scheduleOf = (doctorId: string): DoctorSchedule => {
  const s = seed.doctorSchedules.find((x) => x.doctorId === doctorId && x.isActive);
  assert.ok(s, `schedule for ${doctorId}`);
  return s;
};
const bookedTimes = (doctorId: string, date: string) =>
  seed.appointments.filter((a) => a.doctorId === doctorId && a.appointmentDate === date).map((a) => a.slotTime);

test("shared conformance fixtures (the Android core runs the same file)", () => {
  const fixtures = JSON.parse(
    readFileSync(join(SHARED_DIR, "conformance", "slots.json"), "utf8"),
  ) as { cases: { name: string; doctorId: string; date: string; expectTotal?: number; expectFree?: number; mustNotContain?: string[] }[] };

  for (const c of fixtures.cases) {
    const schedule = scheduleOf(c.doctorId);
    const slots = buildSlots(schedule, c.date, bookedTimes(c.doctorId, c.date));
    if (c.expectTotal !== undefined) {
      assert.equal(slots.length, c.expectTotal, `${c.name}: total slots`);
    }
    if (c.expectFree !== undefined) {
      assert.equal(slots.filter((s) => s.available).length, c.expectFree, `${c.name}: free slots`);
    }
    for (const forbidden of c.mustNotContain ?? []) {
      assert.ok(!slots.some((s) => s.slotTime === forbidden), `${c.name}: ${forbidden} must not be offered`);
    }
  }
});

test("the break is never offered and booked slots are marked taken", () => {
  const schedule = scheduleOf("doc-omar");
  const slots = buildSlots(schedule, "2026-12-29", bookedTimes("doc-omar", "2026-12-29"));
  assert.ok(!slots.some((s) => s.slotTime >= "16:00" && s.slotTime < "17:00"), "break excluded");
  assert.equal(slots.find((s) => s.slotTime === "13:00")?.available, false, "13:00 is booked");
  assert.equal(slots.find((s) => s.slotTime === "17:30")?.available, true, "17:30 is free");
});

test("a day the doctor does not work has no slots at all", () => {
  assert.deepEqual(buildSlots(scheduleOf("doc-karim"), "2026-12-30"), []);
});

test("counts match the seed for the demo day", () => {
  const { total, free } = countSlots(scheduleOf("doc-omar"), "2026-12-29", bookedTimes("doc-omar", "2026-12-29"));
  assert.equal(total, 14);
  assert.equal(free, 5);
});
