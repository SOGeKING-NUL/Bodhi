"use client";

import { Mic } from "lucide-react";
import { useEffect, useRef } from "react";
import { cx } from "./cx";

export interface HoldStampProps {
  holding: boolean;
  onHold: (holding: boolean) => void;
  disabled?: boolean;
  /** also listen for the space bar anywhere on the page, as the discussion room does, unless another control has the focus. Turn off where there are several on one page. */
  space?: boolean;
  className?: string;
}

/** Anything that has its own use for the space bar while it has the focus. */
const CONTROL = "button, a[href], input, textarea, select, summary, audio, video, [contenteditable], [role=button], [role=slider]";

/** The hold-to-speak control: a large stamp button. Held, it is pressed in and reads LET GO TO FINISH. */
export function HoldStamp({ holding, onHold, disabled, space = true, className }: HoldStampProps) {
  const hold = useRef(onHold);
  useEffect(() => { hold.current = onHold; });

  useEffect(() => {
    if (!space || disabled) return;
    // The button itself is a control too: focused, it answers space through its own handlers below.
    const free = (e: KeyboardEvent) => e.code === "Space" && !(e.target as Element | null)?.closest?.(CONTROL) && !document.querySelector("dialog[open]");
    let held = false;
    const down = (e: KeyboardEvent) => { if (free(e)) { e.preventDefault(); if (!e.repeat) { held = true; hold.current(true); } } };
    // A press that began here ends here, even if the focus has moved meanwhile.
    const up = (e: KeyboardEvent) => { if (held && e.code === "Space") { e.preventDefault(); letGo(); } };
    const letGo = () => { if (held) { held = false; hold.current(false); } }; // switching window mid-press never delivers the key-up
    addEventListener("keydown", down);
    addEventListener("keyup", up);
    addEventListener("blur", letGo);
    return () => { letGo(); removeEventListener("keydown", down); removeEventListener("keyup", up); removeEventListener("blur", letGo); };
  }, [space, disabled]);

  const key = (on: boolean) => (e: React.KeyboardEvent) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); if (!e.repeat) onHold(on); } };
  return (
    <button type="button" disabled={disabled} aria-pressed={holding} className={cx("holdstamp", className)}
      onPointerDown={(e) => { if (e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); onHold(true); }} onPointerUp={() => onHold(false)} onPointerCancel={() => onHold(false)}
      onContextMenu={(e) => e.preventDefault()} onKeyDown={key(true)} onKeyUp={key(false)} onBlur={() => { if (holding) onHold(false); }}>
      <span className="holdstamp__face">
        <span className="holdstamp__idle" aria-hidden={holding}><Mic size={20} aria-hidden /><span className="holdstamp__keys">Hold space to speak</span><span className="holdstamp__touch">Hold to speak</span></span>
        <span className="holdstamp__held" aria-hidden={!holding}>Let go to finish</span>
      </span>
    </button>
  );
}
