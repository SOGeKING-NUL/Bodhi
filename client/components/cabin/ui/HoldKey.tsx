"use client";

import { useEffect, useRef } from "react";

export interface HoldKeyProps {
  holding: boolean;
  onHold: (down: boolean) => void;
  disabled?: boolean;
  /** Also listen for the space bar anywhere on the page (not while typing or inside a dialog). On by default. */
  spaceBar?: boolean;
}

/** The space bar, with real thickness. Hold it to speak; let go to finish. */
export function HoldKey({ holding, onHold, disabled, spaceBar = true }: HoldKeyProps) {
  const key = useRef<HTMLButtonElement>(null);
  const hold = useRef(onHold);
  useEffect(() => { hold.current = onHold; });

  useEffect(() => {
    if (!spaceBar || disabled) return;
    // Space belongs to whatever has focus; we only take it when nothing does, or the key itself.
    const free = () => !document.querySelector("dialog[open]") && (document.activeElement === document.body || document.activeElement === key.current);
    const down = (e: KeyboardEvent) => { if (e.code === "Space" && free()) { e.preventDefault(); if (!e.repeat) hold.current(true); } };
    const up = (e: KeyboardEvent) => { if (e.code === "Space") hold.current(false); };
    const away = () => hold.current(false); // switching window mid-press never delivers the key-up
    addEventListener("keydown", down);
    addEventListener("keyup", up);
    addEventListener("blur", away);
    return () => { removeEventListener("keydown", down); removeEventListener("keyup", up); removeEventListener("blur", away); };
  }, [spaceBar, disabled]);

  return (
    <div className="c-holdkey" data-holding={holding ? "" : undefined}>
      <button ref={key} type="button" className="c-key" disabled={disabled} aria-pressed={holding} aria-label="Hold to speak"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); onHold(true); }}
        onPointerUp={() => onHold(false)} onPointerCancel={() => onHold(false)} onContextMenu={(e) => e.preventDefault()}>
        <span className="c-fine">Space</span><span className="c-coarse">{holding ? "Let go to finish" : "Hold to speak"}</span>
      </button>
      <p className="c-holdkey-text" aria-live="polite">
        {holding ? "Let go to finish" : <><span className="c-fine">Hold space to speak</span><span className="c-coarse">Hold to speak</span></>}
      </p>
    </div>
  );
}
