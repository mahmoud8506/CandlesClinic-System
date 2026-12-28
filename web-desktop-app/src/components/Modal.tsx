import { useEffect } from "react";
import type { ReactNode } from "react";

export function Modal({ open, title, sub, onClose, children, footer, wide }: {
  open: boolean; title: string; sub?: string; onClose: () => void;
  children: ReactNode; footer?: ReactNode; wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`modal${wide ? " wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <div>
            <h3>{title}</h3>
            {sub ? <div className="tiny">{sub}</div> : null}
          </div>
          <button className="modal-x" onClick={onClose} aria-label="إغلاق">✕</button>
        </div>
        <div className="modal-body">{children}</div>
        {footer ? <div className="modal-foot">{footer}</div> : null}
      </div>
    </div>
  );
}

export function Confirm({ open, title, message, confirmLabel, danger, onConfirm, onClose }: {
  open: boolean; title: string; message: ReactNode; confirmLabel: string;
  danger?: boolean; onConfirm: () => void; onClose: () => void;
}) {
  return (
    <Modal open={open} title={title} onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose}>إلغاء</button>
          <button className={`btn ${danger ? "danger" : "gold"}`} onClick={() => { onConfirm(); onClose(); }}>{confirmLabel}</button>
        </>
      }>
      <div className="confirm-body">{message}</div>
    </Modal>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="fld">
      <span className="fld-label">{label}</span>
      {children}
      {hint ? <span className="tiny">{hint}</span> : null}
    </label>
  );
}
