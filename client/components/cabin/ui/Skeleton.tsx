"use client";

import { useState, type CSSProperties, type ReactNode } from "react";

export interface SkeletonProps {
  loading: boolean;
  /** Bars laid out exactly like the real content. */
  skeleton: ReactNode;
  children?: ReactNode;
}

/** House pattern 5: the last pass of the warm band is the reveal, and it can turn round on the way. Skeleton and content share one cell, so nothing jumps. */
export function Skeleton({ loading, skeleton, children }: SkeletonProps) {
  // Only content that was waited for gets the sweep, and the masks come off once it has passed.
  const [phase, setPhase] = useState<"loading" | "handoff" | "done">(loading ? "loading" : "done");
  if (loading && phase !== "loading") setPhase("loading");
  if (!loading && phase === "loading") setPhase("handoff");
  return (
    <div className="c-skel" data-phase={phase} aria-busy={loading} onTransitionEnd={(e) => { if (e.propertyName === "--cabin-p" && phase === "handoff") setPhase("done"); }}>
      <div className="c-skel-ghost" aria-hidden>{skeleton}</div>
      <div className="c-skel-real" inert={loading}>{children}</div>
    </div>
  );
}

/** One bar of a skeleton. Width takes any CSS length; height is in px. */
export function SkeletonBar({ w = "100%", h = 14, className }: { w?: string | number; h?: number; className?: string }) {
  return <span className={`c-skel-bar ${className ?? ""}`} style={{ width: w, height: h } as CSSProperties} />;
}
