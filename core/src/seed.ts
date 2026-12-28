import { readFileSync } from "fs";
import { join } from "path";
import type { Seed } from "./types";

import { existsSync } from "fs";

/**
 * Locate `shared/` by walking up from this file, so the same code works from
 * `core/src` (ts-node), `core/dist/src` (compiled) and a bundled build.
 */
function findSharedDir(): string {
  let dir = __dirname;
  for (let i = 0; i < 6; i += 1) {
    const candidate = join(dir, "shared");
    if (existsSync(join(candidate, "seed.json"))) return candidate;
    dir = join(dir, "..");
  }
  throw new Error("shared/seed.json not found — run from inside the repository");
}

export const SHARED_DIR = findSharedDir();

function readJson<T>(file: string): T {
  return JSON.parse(readFileSync(join(SHARED_DIR, file), "utf8")) as T;
}

let cached: Seed | null = null;

/** The one seed every surface renders from. */
export function loadSeed(): Seed {
  if (!cached) {
    cached = readJson<Seed>("seed.json");
  }
  return cached;
}

export interface ClinicRules {
  clinic: { nameAr: string; nameEn: string; productName: string };
  timezone: string;
  currency: string;
  demoDay: string;
  consultFees: { newVisit: number; followUp: number; online: number };
  permissions: Record<string, string[]>;
  money: { seeVisitPrice: string[]; seeAccounts: string[]; seeReports: string[] };
  themes: { id: string; nameAr: string; dark: boolean }[];
}

let rules: ClinicRules | null = null;

export function loadRules(): ClinicRules {
  if (!rules) {
    rules = readJson<ClinicRules>("rules.json");
  }
  return rules;
}

export function conformanceFixtures(): { cases: unknown[] } {
  return readJson<{ cases: unknown[] }>(join("conformance", "slots.json"));
}
