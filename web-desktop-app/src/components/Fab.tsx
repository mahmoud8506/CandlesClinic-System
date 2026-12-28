/** The add action for a page: a floating round button at the bottom, per the agreed look. */
export function Fab({ label, onClick, stacked }: { label: string; onClick: () => void; stacked?: boolean }) {
  return (
    <button className={`fab${stacked ? " fab-stacked" : ""}`} onClick={onClick} aria-label={label} title={label}>
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
    </button>
  );
}
