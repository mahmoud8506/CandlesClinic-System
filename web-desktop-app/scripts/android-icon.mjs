/**
 * Puts the clinic's real logo on the generated Android project.
 * The APK workflow creates android/ with `npx cap add android`, so the launcher
 * icon and splash are copied in by this Capacitor sync hook, not hand-edited.
 * Source art lives in resources/ (wordmark on cream, every density pre-rendered).
 */
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const res = join(root, "android", "app", "src", "main", "res");
const src = join(root, "resources", "android");

if (!existsSync(res)) {
  console.log("[icon] no android project yet — nothing to do");
  process.exit(0);
}

const CREAM = "#F7F2E7";
for (const dir of readdirSync(src)) {
  const from = join(src, dir);
  if (!statSync(from).isDirectory()) continue;
  const to = join(res, dir);
  mkdirSync(to, { recursive: true });
  for (const file of readdirSync(from)) {
    if (file === "splash.png") continue;
    cpSync(join(from, file), join(to, file));
  }
}

// Adaptive icon (Android 8+): cream background, wordmark as the foreground layer.
const adaptive = (name) => `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@mipmap/${name}" />
</adaptive-icon>
`;
const anydpi = join(res, "mipmap-anydpi-v26");
mkdirSync(anydpi, { recursive: true });
writeFileSync(join(anydpi, "ic_launcher.xml"), adaptive("ic_launcher_foreground"));
writeFileSync(join(anydpi, "ic_launcher_round.xml"), adaptive("ic_launcher_foreground"));
mkdirSync(join(res, "values"), { recursive: true });
writeFileSync(join(res, "values", "ic_launcher_background.xml"),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">${CREAM}</color>
</resources>
`);

// Splash: every drawable-*dpi the template ships gets the cream logo page.
const splash = join(src, "mipmap-xxxhdpi", "splash.png");
if (existsSync(splash)) {
  for (const dir of readdirSync(res)) {
    if (!dir.startsWith("drawable")) continue;
    const target = join(res, dir, "splash.png");
    if (existsSync(target)) cpSync(splash, target);
  }
}
console.log("[icon] launcher icon + splash applied");
