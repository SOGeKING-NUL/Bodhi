"use client";

import { useId, useState, type ReactNode } from "react";
import { cx } from "../_ui";

/** Something folded shut under its own first line. The closed part stays out of reach of the keyboard. */
export function Fold({ title, open: startOpen = false, cue = ["Unfold", "Fold"], children, className }: { title: ReactNode; open?: boolean; cue?: readonly [string, string]; children: ReactNode; className?: string }) {
  const [open, setOpen] = useState(startOpen);
  const id = useId();
  return (
    <div className={cx("fold", className)} data-open={open || undefined}>
      <button type="button" className="fold__head" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        {title}<span className="fold__cue">{cue[open ? 1 : 0]}</span>
      </button>
      <div id={id} className="fold__body"><div>{children}</div></div>
    </div>
  );
}
