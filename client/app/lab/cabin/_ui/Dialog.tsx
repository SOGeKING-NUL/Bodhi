"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** The explanation under the title. */
  children?: ReactNode;
  /** Buttons, right-aligned; the safe choice first. */
  actions?: ReactNode;
}

/** A native dialog, so focus is trapped and Escape closes it. */
export function Dialog({ open, onClose, title, children, actions }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);
  return (
    <dialog ref={ref} className="c-dialog" aria-labelledby={id} onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="c-dialog-body">
        <h2 id={id} className="c-heading">{title}</h2>
        {children && <div className="c-dialog-text">{children}</div>}
        {actions && <div className="c-dialog-actions">{actions}</div>}
      </div>
    </dialog>
  );
}
