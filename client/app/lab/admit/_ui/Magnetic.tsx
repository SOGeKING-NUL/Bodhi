"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cx } from "./cx";

export interface MagneticProps {
  children: ReactNode;
  /** px from the edge at which it starts to lean */
  reach?: number;
  /** the most it moves, in px */
  max?: number;
  /** the most it turns, in degrees: a slip being picked up */
  turn?: number;
  className?: string;
}

/** Pattern 3. What is inside leans toward the cursor and springs home when it leaves. Mouse only, and off under reduced motion. One per screen. */
export function Magnetic({ children, reach = 80, max = 8, turn = 0, className }: MagneticProps) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !matchMedia("(hover: hover) and (pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const move = (e: PointerEvent) => {
      const box = el.getBoundingClientRect();
      const dx = e.clientX - (box.left + box.width / 2), dy = e.clientY - (box.top + box.height / 2);
      const near = Math.abs(dx) < box.width / 2 + reach && Math.abs(dy) < box.height / 2 + reach;
      if (near) el.dataset.near = ""; else delete el.dataset.near;
      const lean = (d: number) => `${near ? Math.max(-max, Math.min(max, d * 0.3)).toFixed(1) : 0}px`;
      el.style.setProperty("--mx", lean(dx));
      el.style.setProperty("--my", lean(dy));
      el.style.setProperty("--mr", `${near ? ((dx / (box.width / 2 + reach)) * turn).toFixed(2) : 0}deg`);
    };
    addEventListener("pointermove", move, { passive: true });
    return () => removeEventListener("pointermove", move);
  }, [reach, max, turn]);
  return <span ref={ref} className={cx("magnet", className)}><span className="magnet__in">{children}</span></span>;
}
