"use client";

import { useEffect, useRef, useState } from "react";
import { Button, FILL_MS, type ButtonProps } from "./Button";

export interface ProgressButtonProps extends Omit<ButtonProps, "busy" | "progress" | "onClick"> {
  /** Said under the bar while it fills: "Preparing your questions". */
  busyLabel: string;
  /** How long the pretend wait takes, in ms. */
  duration?: number;
  /** Called when the bar is full. Navigate from here. */
  onDone?: () => void;
  /** If given, the bar grows back into a button with this label; onNext runs when it is pressed. */
  doneLabel?: string;
  onNext?: () => void;
}

/** House pattern 6 for the lab: the button becomes its own progress bar, then the next step. */
export function ProgressButton({ busyLabel, duration = 2400, onDone, doneLabel, onNext, children, ...rest }: ProgressButtonProps) {
  const [stage, setStage] = useState<"idle" | "running" | "done">("idle");
  const [progress, setProgress] = useState(0);
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; });

  useEffect(() => {
    if (stage !== "running") return;
    const start = performance.now();
    let full: ReturnType<typeof setTimeout>;
    const tick = setInterval(() => {
      const f = Math.min(1, (performance.now() - start) / duration);
      setProgress(1 - (1 - f) ** 2); // quick at first, slower near the end, like a real wait
      if (f < 1) return;
      clearInterval(tick);
      full = setTimeout(() => { setStage("done"); done.current?.(); }, FILL_MS); // the bar is seen to fill before it turns into anything
    }, 160);
    return () => { clearInterval(tick); clearTimeout(full); };
  }, [stage, duration]);

  const grown = stage === "done" && !!doneLabel;
  return (
    <span className="c-progbtn" data-wide={rest.wide ? "" : undefined}>
      <Button {...rest} busy={stage !== "idle" && !grown} progress={progress} busyLabel={busyLabel}
        onClick={grown ? onNext : () => { setProgress(0); setStage("running"); }}>
        {doneLabel ? <span className="c-progbtn-labels"><span aria-hidden={grown || undefined}>{children}</span><span aria-hidden={!grown || undefined}>{doneLabel}</span></span> : children}
      </Button>
      <span role="status" className="c-progbtn-note">{stage === "running" ? busyLabel : ""}</span>
    </span>
  );
}
