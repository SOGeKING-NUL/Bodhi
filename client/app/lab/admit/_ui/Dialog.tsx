"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cx } from "./cx";

export interface DialogProps { open: boolean; onClose: () => void; title: string; children?: ReactNode; /** the buttons, right-aligned under the text */ actions?: ReactNode; className?: string }

/** A sheet laid over a dimmed desk. The native dialog traps focus and closes on Escape. */
export function Dialog({ open, onClose, title, children, actions, className }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (open && !el?.open) el?.showModal();
    else if (!open && el?.open) el.close();
  }, [open]);
  return (
    <dialog ref={ref} className={cx("dlg", className)} aria-label={title} onClose={onClose}>
      <h2 className="heading">{title}</h2>
      {children && <div className="dlg__body">{children}</div>}
      {actions && <div className="dlg__actions">{actions}</div>}
    </dialog>
  );
}
