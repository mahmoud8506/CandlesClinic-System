/** One icon family for the whole app: line icons on pastel rounded tiles. */
export const ICONS: Record<string, string> = {
  home: "M3 10.5 12 3l9 7.5M5.5 9.5V20h13V9.5",
  calendar: "M4 6.5h16v13H4zM8 3v4M16 3v4M4 11h16",
  check: "M4 6h16v14H4zM8 3v3M16 3v3M8.5 13.5l2.5 2.5 4.5-5",
  stethoscope: "M6 3v6a4 4 0 0 0 8 0V3M10 15a4 4 0 1 0 8 0v-2M18 9v4",
  list: "M4 6h16M4 12h16M4 18h10",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  folder: "M3 7h6l2 2h10v10H3z",
  gift: "M4 11h16v9H4zM3 8h18v3H3zM12 8v12M8.5 8a2.5 2.5 0 1 1 3.5-2.3A2.5 2.5 0 1 1 15.5 8",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 21c0-4 3.4-6 7.5-6s7.5 2 7.5 6",
  chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  more: "M4 7h16M4 12h16M4 17h16",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.5 2",
  gear: "M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM19 12l2-1-2-4-2 .8-2.2-1.3L14.4 4h-4.8l-.4 2.5L7 7.8 5 7 3 11l2 1v2l-2 1 2 4 2-.8 2.2 1.3.4 2.5h4.8l.4-2.5L17 16.2l2 .8 2-4-2-1z",
};

export function NavIcon({ name }: { name: string }) {
  return (
    <span className="nav-ico" aria-hidden>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
        strokeLinecap="round" strokeLinejoin="round">
        <path d={ICONS[name] ?? ICONS.grid} />
      </svg>
    </span>
  );
}
