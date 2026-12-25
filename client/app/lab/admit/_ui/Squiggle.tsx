"use client";

import { useEffect, useRef } from "react";
import { cx } from "./cx";

export interface SquiggleProps {
  /** someone is speaking: the pen moves */
  active?: boolean;
  /** loudness from 0 to 1, as a number or a function read every frame. Without it, a speech-like level is made up. */
  level?: number | (() => number);
  ink?: "pen" | "marker" | "stamp";
  className?: string;
}

const W = 200, H = 28, POINTS = 44;

/** One pen line, pinned at both ends, as tall as `level`. */
function shape(level: number, phase: number) {
  let d = `M0 ${H / 2}`;
  for (let i = 1; i < POINTS; i++) {
    const at = i / (POINTS - 1);
    const wave = Math.sin(i * 0.92 + phase) * 0.62 + Math.sin(i * 2.31 - phase * 1.7) * 0.38;
    d += ` L${(at * W).toFixed(1)} ${(H / 2 + wave * Math.sin(Math.PI * at) * level * (H / 2 - 2)).toFixed(1)}`;
  }
  return d;
}
/** Speech comes in bursts with short gaps. */
const talk = (s: number) => 0.2 + 0.75 * Math.abs(Math.sin(s * 2.9) * Math.sin(s * 1.27 + 1)) * (Math.sin(s * 0.71) > -0.55 ? 1 : 0.15);

/** The pen waveform: the one thing that moves while a person speaks. While it is live it is marigold, as everything live is; at rest it is a line in `ink`. Under reduced motion it holds still. */
export function Squiggle({ active = false, level, ink = "pen", className }: SquiggleProps) {
  const path = useRef<SVGPathElement>(null);
  const source = useRef(level);
  useEffect(() => { source.current = level; });

  useEffect(() => {
    const el = path.current;
    if (!el) return;
    if (!active || matchMedia("(prefers-reduced-motion: reduce)").matches) return el.setAttribute("d", shape(active ? 0.5 : 0, 0));
    let frame = 0, now = 0;
    const from = performance.now();
    const draw = (t: number) => {
      const s = (t - from) / 1000, src = source.current;
      now += ((typeof src === "function" ? src() : src ?? talk(s)) - now) * 0.16;
      el.setAttribute("d", shape(now, s * 7));
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [active]);

  return (
    <svg className={cx("squiggle", ink !== "pen" && `squiggle--${ink}`, className)} data-live={active || undefined} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden>
      <path ref={path} vectorEffect="non-scaling-stroke" d={`M0 ${H / 2}H${W}`} />
    </svg>
  );
}
