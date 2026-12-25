"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { cx } from "./cx";

export interface TiltSliderProps { value: number; onChange: (value: number) => void; min?: number; max?: number; step?: number; label: string; format?: (value: number) => string; className?: string }

/** Pattern 9. A ruler with a paper tag hanging from the marker; the tag swings with the speed of the drag and settles like a pendulum. */
export function TiltSlider({ value, onChange, min = 0, max = 100, step = 1, label, format = String, className }: TiltSliderProps) {
  const tag = useRef<HTMLSpanElement>(null);
  const swing = useRef({ angle: 0, speed: 0, push: 0, frame: 0, at: value, time: 0 });

  useEffect(() => {
    const s = swing.current, now = performance.now();
    const width = tag.current?.parentElement?.offsetWidth ?? 0;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (s.time && !still) s.push = Math.max(-15, Math.min(15, (((value - s.at) / (max - min)) * width) / Math.max(8, now - s.time) * 14));
    s.at = value;
    s.time = now;
    if (still || s.frame) return;
    const step = () => {
      s.speed += (s.push - s.angle) * 0.14 - s.speed * 0.2;
      s.angle += s.speed;
      s.push *= 0.82; // the drag stops pushing; the tag swings back by itself
      tag.current?.style.setProperty("--r", `${s.angle.toFixed(2)}deg`);
      s.frame = Math.abs(s.angle) + Math.abs(s.speed) + Math.abs(s.push) > 0.05 ? requestAnimationFrame(step) : 0;
    };
    s.frame = requestAnimationFrame(step);
  }, [value, min, max]);
  useEffect(() => () => cancelAnimationFrame(swing.current.frame), []);

  return (
    <div className={cx("tilt", className)} style={{ "--v": (value - min) / (max - min) } as CSSProperties}>
      <input type="range" aria-label={label} aria-valuetext={format(value)} min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <span ref={tag} className="tilt__tag" aria-hidden><span>{format(value)}</span></span>
    </div>
  );
}
