import { PlatformGlyph } from "./Icon";

/** The add action for a page: one labelled pill at the bottom, per the agreed look. */
export function Fab({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button className="fab" onClick={onClick} aria-label={label} title={label}>
      <PlatformGlyph name="add" size={20}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
      </PlatformGlyph>
      <span>{label}</span>
    </button>
  );
}
