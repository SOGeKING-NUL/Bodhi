"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { ButtonSize } from "./Button";

export interface HoldConfirmProps {
  /** "Hold to end the interview" */
  children: ReactNode;
  onConfirm: () => void;
  /** Announced when the hold completes. */
  doneLabel?: string;
  size?: ButtonSize;
  wide?: boolean;
}

/** House pattern 2: hold for 1.2s to do something that cannot be undone. Letting go early drains it. */
export function HoldConfirm({ children, onConfirm, doneLabel = "Done", size = "md", wide }: HoldConfirmProps) {
  const [held, setHeld] = useState(false);
  const [fired, setFired] = useState(false);
  useEffect(() => {
    if (!fired) return;
    const t = setTimeout(() => setFired(false), 1400);
    return () => clearTimeout(t);
  }, [fired]);

  const stop = () => setHeld(false);
  return (
    <button type="button" className="c-btn c-hold" data-kind="danger" data-size={size} data-wide={wide ? "" : undefined} data-held={held || fired ? "" : undefined} data-fired={fired ? "" : undefined}
      onPointerDown={() => setHeld(true)} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onBlur={stop} onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) setHeld(true); }} onKeyUp={stop}>
      <span className="c-btn-label">{children}</span>
      {/* The same words in dark ink, uncovered by the sweep, so they stay readable on the fill. */}
      <span className="c-hold-fill" aria-hidden
        onTransitionEnd={(e) => { if (held && !fired && e.propertyName === "clip-path") { setFired(true); setHeld(false); onConfirm(); } }}>
        {children}
      </span>
      <span className="c-sr" aria-live="polite">{fired ? doneLabel : ""}</span>
    </button>
  );
}
