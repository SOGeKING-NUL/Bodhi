"use client";

import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";

const REACH = 27; // 0.3 of this is the 8px the button may travel
const near = (n: number) => Math.max(-REACH, Math.min(REACH, n));
/* Two springs (stiffness, damping), as in motion.ts: catching up with the hand without overshoot, and settling back home with a little.
   Written out here because this is the only thing on the landing that would need the motion library. */
const CATCH = [1071, 65.4] as const, SETTLE = [260, 20] as const;

/** House pattern 3. Wrap the one closing button of a landing page; mouse only. It leans after the pointer and springs home. */
export function Magnetic({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const lean = useRef({ frame: 0, last: 0, spring: CATCH as readonly [number, number], axes: [{ at: 0, v: 0, to: 0 }, { at: 0, v: 0, to: 0 }] });
  useEffect(() => { const l = lean.current; return () => cancelAnimationFrame(l.frame); }, []);

  const go = (x: number, y: number, spring: readonly [number, number]) => {
    const l = lean.current;
    l.axes[0].to = x; l.axes[1].to = y; l.spring = spring;
    if (l.frame) return; // already on its way: it turns towards the new place from where it is, at the speed it has
    const step = (now: number) => {
      const [k, c] = l.spring;
      let moving = false;
      for (let left = Math.min(0.05, (now - l.last) / 1000); left > 0; left -= 0.004) {
        const dt = Math.min(0.004, left);
        for (const a of l.axes) { a.v += (k * (a.to - a.at) - c * a.v) * dt; a.at += a.v * dt; }
      }
      l.last = now;
      for (const a of l.axes) { if (Math.abs(a.to - a.at) < 0.05 && Math.abs(a.v) < 1) { a.at = a.to; a.v = 0; } else moving = true; }
      ref.current?.style.setProperty("--mx", l.axes[0].at.toFixed(2));
      ref.current?.style.setProperty("--my", l.axes[1].at.toFixed(2));
      l.frame = moving ? requestAnimationFrame(step) : 0;
    };
    l.last = performance.now();
    l.frame = requestAnimationFrame(step);
  };
  const move = (e: PointerEvent<HTMLSpanElement>) => {
    if (e.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = e.currentTarget.getBoundingClientRect();
    go(near(e.clientX - box.left - box.width / 2), near(e.clientY - box.top - box.height / 2), CATCH);
  };
  return <span ref={ref} className="c-magnet" onPointerMove={move} onPointerLeave={() => go(0, 0, SETTLE)}>{children}</span>;
}
