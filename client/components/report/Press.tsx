"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { SET } from "@/components/cabin/ui";
import "./press.css";

/** From the moment `on` is true until the stamp has gone up again, in ms. The timings inside it are in press.css. */
export const PRESS_MS = 1150;

const Front = () => (
  <svg viewBox="0 0 120 132" aria-hidden>
    <path d="M60 4 C80 4 86 18 82 32 C79 44 71 50 71 66 L74 92 H46 L49 66 C49 50 41 44 38 32 C34 18 40 4 60 4 Z" fill={SET.deskLip} />
    <path d="M60 4 C80 4 86 18 82 32 C79 44 71 50 71 66 L74 92 H62 L62 66 C62 48 70 40 70 26 C70 14 66 7 60 4 Z" fill={SET.deskLeg} />
    <rect x="42" y="86" width="36" height="9" rx="2" fill={SET.metal} />
    <rect x="2" y="94" width="116" height="28" rx="4" fill={SET.desk} />
    <rect x="2" y="112" width="116" height="10" rx="3" fill={SET.deskLeg} />
    <rect x="5" y="122" width="110" height="8" fill="var(--b-green-deep)" />
  </svg>
);
const Above = () => (
  <svg viewBox="0 0 200 92" aria-hidden>
    <rect x="1" y="1" width="198" height="90" rx="9" fill={SET.deskLeg} />
    <rect x="1" y="1" width="198" height="82" rx="9" fill={SET.desk} />
    <circle cx="100" cy="42" r="33" fill={SET.metal} />
    <circle cx="100" cy="42" r="28" fill={SET.deskLeg} />
    <circle cx="97" cy="38" r="24" fill={SET.deskLip} />
  </svg>
);

/**
 * Whatever is inside gets stamped. When `on` turns true a rubber stamp comes down on the `.ev-mark` in it, the paper gives a little,
 * and the print is there when the stamp goes up. Until then the print is hidden.
 * `view` is how we look at the desk: across it, or straight down.
 */
export function Press({ on, view, className = "", children }: { on: boolean; view: "front" | "above"; className?: string; children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  // The sheet may be lying in perspective, so the place comes from where the print really is on the screen.
  useLayoutEffect(() => {
    if (!on || !host.current) return; // measuring makes the browser lay the sheet out and fetch its fonts, so not before it is needed
    const at = host.current.getBoundingClientRect(), mark = host.current.querySelector(".ev-mark")?.getBoundingClientRect();
    if (!mark) return;
    const { style } = host.current;
    style.setProperty("--at-x", `${mark.left + mark.width / 2 - at.left}px`);
    style.setProperty("--at-y", `${mark.top + mark.height / 2 - at.top}px`);
    style.setProperty("--at-w", `${mark.width}px`);
  }, [on]);
  return (
    <div ref={host} className={`ev-press ${className}`} data-press={on ? "down" : "wait"} data-view={view}>
      {children}
      <span className="ev-tool">{view === "front" ? <Front /> : <Above />}</span>
    </div>
  );
}
