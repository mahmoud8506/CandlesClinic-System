import { test } from "node:test";
import assert from "node:assert/strict";
import { loadRules, loadSeed } from "../src/seed";
import { offerDiscountPercent, servicePrice } from "../src/pricing";
import { toArabicDate, toArabicTime } from "../src/time";

const seed = loadSeed();
loadRules();   // configures the pure modules from shared/rules.json
const rules = loadRules();

test("the brand is Candles Clinics in English, with no Arabic transliteration, and the product stays Candles Appointment", () => {
  assert.equal(rules.clinic.nameAr, "Candles Clinics");
  assert.equal(rules.clinic.nameEn, "Candles Clinics");
  assert.equal(rules.clinic.productName, "Candles Appointment");
});

test("13 themes are defined once in shared/rules.json", () => {
  assert.equal(rules.themes.length, 13);
  assert.equal(new Set(rules.themes.map((t) => t.id)).size, 13);
});

test("prices come from the seed", () => {
  assert.equal(servicePrice(seed, "srv-carbon-laser"), 400);
  assert.equal(servicePrice(seed, "srv-facial"), 600);
  assert.equal(servicePrice(seed, "srv-derma-consult"), 250);
});

test("offers keep their original price and discount", () => {
  const laser = seed.offers.find((o) => o.id === "off-laser-6");
  assert.ok(laser);
  assert.equal(laser.priceEgp, 4500);
  assert.equal(offerDiscountPercent(laser), 17);
});

test("the clinic is cosmetic only — no OB/GYN anywhere in the seed", () => {
  const dump = JSON.stringify(seed);
  for (const banned of ["نساء", "توليد", "حمل", "OB", "gynec"]) {
    assert.ok(!dump.includes(banned), `seed must not contain ${banned}`);
  }
});

test("Arabic dates and times render the demo day correctly", () => {
  assert.equal(toArabicDate("2026-12-29"), "الثلاثاء 29 ديسمبر 2026");
  assert.equal(toArabicTime("13:30"), "٠١:٣٠ م");
  assert.equal(toArabicTime("09:00"), "٠٩:٠٠ ص");
});
