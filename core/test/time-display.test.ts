import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { toArabicTime } from "../src/time";

// Any time a person reads must come from the one Arabic formatter. This guards
// every surface built from the shared core: a stray Latin "17:30" in a screen
// fails the build instead of reaching the clinic.
const WEB_SRC = join(__dirname, "..", "..", "..", "web-desktop-app", "src");

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return tsxFiles(full);
    return name.endsWith(".tsx") || name.endsWith(".ts") ? [full] : [];
  });
}

// Lines that mention slotTime but are not rendering it: keys, comparisons,
// sorting, state plumbing.
const NOT_RENDERED = /toArabicTime|localeCompare|===|key=|className=|onClick=|value=|\.map\(|filter\(|slotTime:|setSlot|useState|slotsFor|slotTime\b\s*[,)]|const |\breturn\b.*slotTime\b.*\.|typeof/;

test("no screen renders a raw slotTime", () => {
  const offenders: string[] = [];
  for (const file of tsxFiles(WEB_SRC)) {
    const lines = readFileSync(file, "utf8").split("\n");
    lines.forEach((line, i) => {
      if (!line.includes("slotTime")) return;
      if (NOT_RENDERED.test(line)) return;
      offenders.push(`${file.replace(WEB_SRC, "web-desktop-app/src")}:${i + 1}  ${line.trim()}`);
    });
  }
  assert.deepEqual(offenders, [], `raw times found:\n${offenders.join("\n")}`);
});

test("the formatter is Arabic-Indic for every hour of the day", () => {
  for (let h = 0; h < 24; h++) {
    for (const m of ["00", "30"]) {
      const out = toArabicTime(`${String(h).padStart(2, "0")}:${m}`);
      assert.match(out, /^[٠-٩]{2}:[٠-٩]{2} [صم]$/, `${h}:${m} -> ${out}`);
    }
  }
});
