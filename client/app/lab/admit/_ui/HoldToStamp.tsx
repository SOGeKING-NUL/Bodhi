"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "./cx";

export interface HoldToStampProps {
  /** the button's words: "Hold to end" */
  children: ReactNode;
  /** what the stamp reads: ENDED, REMOVED */
  stamp: string;
  onConfirm: () => void;
  size?: "sm" | "md" | "lg";
  full?: boolean;
  disabled?: boolean;
  className?: string;
}

/** Pattern 2, hold to confirm. A red stamp lowers while you hold (1.2s) and lands with a thud; let go early and it lifts away. Space and Enter hold it too. */
export function HoldToStamp({ children, stamp, onConfirm, size = "md", full, disabled, className }: HoldToStampProps) {
  const [holding, setHolding] = useState(false);
  const [done, setDone] = useState(false);
  const confirm = useRef(onConfirm);
  useEffect(() => { confirm.current = onConfirm; });

  const hold = (on: boolean) => { if (!done && !disabled) setHolding(on); };
  return (
    <button type="button" disabled={disabled} className={cx("btn btn--danger hts", size !== "md" && `btn--${size}`, full && "btn--full", className)} data-holding={holding || undefined} data-done={done || undefined}
      onPointerDown={(e) => { if (e.button === 0) hold(true); }} onPointerUp={() => hold(false)} onPointerLeave={() => hold(false)} onPointerCancel={() => hold(false)} onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); hold(true); } }}
      onKeyUp={(e) => { if (e.key === " " || e.key === "Enter") hold(false); }} onBlur={() => hold(false)}>
      <span className="btn__face">
        {/* the action fires when the fill really arrives, not on a timer guess */}
        <span className="hts__fill" onTransitionEnd={(e) => { if (holding && e.propertyName === "transform") { setHolding(false); setDone(true); setTimeout(() => confirm.current(), 260); /* let the thud be seen */ } }} />
        <span className="btn__label">{children}</span>
      </span>
      <span className="hts__stamp" aria-hidden><span className="stamp stamp--alert stamp--sm">{stamp}</span></span>
      <span className="sr" role="status">{done ? stamp : ""}</span>
    </button>
  );
}
