"use client";

import { animate, useMotionValue, useMotionValueEvent } from "motion/react";
import { useRef, type PointerEvent, type ReactNode } from "react";
import { CATCH, SETTLE } from "./motion";

const REACH = 27; // 0.3 of this is the 8px the button may travel
const near = (n: number) => Math.max(-REACH, Math.min(REACH, n));

/** House pattern 3. Wrap the one closing button of a landing page; mouse only. It leans after the pointer and springs home. */
export function Magnetic({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const x = useMotionValue(0), y = useMotionValue(0);
  useMotionValueEvent(x, "change", (v) => ref.current?.style.setProperty("--mx", v.toFixed(2)));
  useMotionValueEvent(y, "change", (v) => ref.current?.style.setProperty("--my", v.toFixed(2)));

  const move = (e: PointerEvent<HTMLSpanElement>) => {
    if (e.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = e.currentTarget.getBoundingClientRect();
    animate(x, near(e.clientX - box.left - box.width / 2), CATCH);
    animate(y, near(e.clientY - box.top - box.height / 2), CATCH);
  };
  const home = () => { animate(x, 0, SETTLE); animate(y, 0, SETTLE); };
  return <span ref={ref} className="c-magnet" onPointerMove={move} onPointerLeave={home}>{children}</span>;
}
