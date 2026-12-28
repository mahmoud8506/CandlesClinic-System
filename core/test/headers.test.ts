import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { toArabicDate, todayIso } from "../src/time";

const WEB = join(__dirname, "..", "..", "..", "web-desktop-app");

function files(dir: string, ext: string[]): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return files(full, ext);
    return ext.some((e) => name.endsWith(e)) ? [full] : [];
  });
}

test("todayIso is the real current date, not the demo day", () => {
  const now = new Date(2026, 11, 28, 9, 30);
  assert.equal(todayIso(now), "2026-12-28");
  assert.equal(toArabicDate(todayIso(now)), "الإثنين 28 ديسمبر 2026");
});

test("no screen header presents the demo day as today", () => {
  const offenders: string[] = [];
  for (const file of files(join(WEB, "src"), [".tsx"])) {
    readFileSync(file, "utf8").split("\n").forEach((line, i) => {
      if (!line.includes('className="sub"') || !line.includes("toArabicDate")) return;
      const showsToday = line.includes("todayIso()");
      const labelsData = line.includes("بيانات");
      if (!showsToday && !labelsData) {
        offenders.push(`${file.replace(WEB, "web-desktop-app")}:${i + 1}  ${line.trim()}`);
      }
    });
  }
  assert.deepEqual(offenders, [], `headers printing the demo day as today:\n${offenders.join("\n")}`);
});

test("every icon the installer config points at exists in the repo", () => {
  const pkg = JSON.parse(readFileSync(join(WEB, "package.json"), "utf8"));
  const paths = [
    pkg.build?.win?.icon,
    pkg.build?.nsis?.installerIcon,
    pkg.build?.nsis?.uninstallerIcon,
  ].filter(Boolean) as string[];
  assert.ok(paths.length >= 3, "icon paths missing from the electron-builder config");
  for (const p of paths) {
    assert.ok(existsSync(join(WEB, p)), `${p} is referenced by the installer config but not in the repo`);
  }
});
