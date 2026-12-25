"use client";

import { useEffect, useRef, useState } from "react";
import { Button, type ButtonProps } from "./Button";

/** A believable wait: quick at first, slowing near the end, in typewriter-sized jumps. Returns null when idle. */
export function useFakeProgress(running: boolean, duration: number, onDone?: () => void): number | null {
  const [pct, setPct] = useState<number | null>(null);
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; });
  useEffect(() => {
    if (!running) return setPct(null);
    const from = performance.now();
    setPct(0);
    const timer = setInterval(() => {
      const t = Math.min(1, (performance.now() - from) / duration);
      setPct(Math.round(100 * (1 - (1 - t) ** 1.8)));
      if (t === 1) { clearInterval(timer); done.current?.(); }
    }, 90);
    return () => clearInterval(timer);
  }, [running, duration]);
  return pct;
}

export interface ProgressProps extends Omit<ButtonProps, "progress" | "busyLabel" | "onClick"> {
  /** what the ticket strip says while it fills */
  busyLabel: string;
  /** the label once it is done: the button it becomes. Leave out if `onDone` moves on. */
  doneLabel?: string;
  /** how long the simulated wait lasts, in ms */
  duration?: number;
  /** a real percentage from 0 to 100, if there is one; otherwise the wait is simulated */
  percent?: number;
  onStart?: () => void;
  onDone?: () => void;
}

/** Pattern 6. The stamp button becomes a ticket strip that fills, then becomes the next button. */
export function Progress({ busyLabel, doneLabel, duration = 2600, percent, onStart, onDone, children, ...button }: ProgressProps) {
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const fake = useFakeProgress(running, duration, () => { setRunning(false); setFinished(true); onDone?.(); });
  const shown = percent ?? fake;
  return (
    <Button {...button} busyLabel={busyLabel} progress={shown ?? undefined} onClick={() => { if (finished && doneLabel) return; onStart?.(); if (percent === undefined) setRunning(true); }}>
      {finished && doneLabel ? doneLabel : children}
    </Button>
  );
}
