import type { ReactNode } from "react";
import { MATERIAL_ICONS } from "./iconsMaterial";
/** One icon family for the whole app: line icons on pastel rounded tiles. */
export const ICONS: Record<string, string> = {
  home: "M3 10.5 12 3l9 7.5M5.5 9.5V20h13V9.5",
  bell: "M12 3a5 5 0 0 0-5 5v4l-2 3h14l-2-3V8a5 5 0 0 0-5-5zM10 18a2 2 0 0 0 4 0",
  calendar: "M4 6.5h16v13H4zM8 3v4M16 3v4M4 11h16",
  check: "M4 6h16v14H4zM8 3v3M16 3v3M8.5 13.5l2.5 2.5 4.5-5",
  stethoscope: "M6 3v6a4 4 0 0 0 8 0V3M10 15a4 4 0 1 0 8 0v-2M18 9v4",
  list: "M4 6h16M4 12h16M4 18h10",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  folder: "M3 7h6l2 2h10v10H3z",
  gift: "M4 11h16v9H4zM3 8h18v3H3zM12 8v12M8.5 8a2.5 2.5 0 1 1 3.5-2.3A2.5 2.5 0 1 1 15.5 8",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 21c0-4 3.4-6 7.5-6s7.5 2 7.5 6",
  chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  box: "M3 8h18v12H3zM3 8l2-4h14l2 4M9 12h6",
  more: "M4 7h16M4 12h16M4 17h16",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.5 2",
  gear: "M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM19 12l2-1-2-4-2 .8-2.2-1.3L14.4 4h-4.8l-.4 2.5L7 7.8 5 7 3 11l2 1v2l-2 1 2 4 2-.8 2.2 1.3.4 2.5h4.8l.4-2.5L17 16.2l2 .8 2-4-2-1z",
};


/**
 * The APK runs the same bundle as the web app, so the phone-only icon family is
 * picked at runtime: inside the Android shell (Capacitor reports it) the app uses
 * the Material filled icons of candles-clinics1, everywhere else the line icons
 * above are untouched.
 */
export function isNativeShell(): boolean {
  if (typeof window === "undefined") return false;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(cap?.isNativePlatform?.()) || location.protocol === "capacitor:";
}

function Filled({ name, size }: { name: string; size?: number }) {
  const mark = MATERIAL_ICONS[name] ?? MATERIAL_ICONS.grid;
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden
      {...(size ? { width: size, height: size } : {})}
      dangerouslySetInnerHTML={{ __html: mark }} />
  );
}

export function NavIcon({ name }: { name: string }) {
  return (
    <span className="nav-ico" aria-hidden>
      {isNativeShell() ? (
        <Filled name={name} />
      ) : (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
          strokeLinecap="round" strokeLinejoin="round">
          <path d={ICONS[name] ?? ICONS.grid} />
        </svg>
      )}
    </span>
  );
}

/**
 * An action icon. Inside the Android shell it becomes the matching Material filled
 * glyph; on the web and in the exe the exact markup passed in is rendered untouched.
 */
export function PlatformGlyph({ name, size, children }: { name: string; size?: number; children: ReactNode }) {
  if (isNativeShell()) return <Filled name={name} size={size} />;
  return <>{children}</>;
}
