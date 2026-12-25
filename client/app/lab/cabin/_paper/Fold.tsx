"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { makeRoom } from "../_ui/Glide";

/** Something folded shut under its own first line. The closed part stays out of reach of the keyboard, and what comes after it slides. */
export function Fold({ title, open: startOpen = false, cue = ["Unfold", "Fold"], children }: { title: ReactNode; open?: boolean; cue?: readonly [string, string]; children: ReactNode }) {
  const [open, setOpen] = useState(startOpen);
  const fold = useRef<HTMLDivElement>(null);
  const id = useId();
  return (
    <div ref={fold} className="fold" data-open={open ? "" : undefined}>
      <button type="button" className="fold__head" aria-expanded={open} aria-controls={id} onClick={() => makeRoom(fold.current, () => setOpen(!open))}>
        {title}<span className="fold__cue">{cue[open ? 1 : 0]}</span>
      </button>
      <div id={id} className="fold__body">{children}</div>
    </div>
  );
}
