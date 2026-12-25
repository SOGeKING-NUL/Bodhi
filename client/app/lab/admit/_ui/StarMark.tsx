"use client";

import { useId } from "react";
import { cx } from "./cx";

const STAR = "M12 2.9l2.7 6.1 6.5.6-4.9 4.4 1.5 6.5-5.8-3.5-5.7 3.5 1.5-6.5-5-4.4 6.6-.6z";

// One zigzag across the box, as a pen colours something in without lifting; the star's outline clips it.
const HATCH = Array.from({ length: 13 }, (_, i) => {
  const s = 5 + i * 3;
  const low = s <= 24 ? `0 ${s}` : `${s - 24} 24`, high = s <= 24 ? `${s} 0` : `24 ${s - 24}`;
  return i % 2 ? `${high} ${low}` : `${low} ${high}`;
}).join(" ");

/** Pattern 10, the one place for a little play: a star that is drawn and then hatched in. Marking it off rubs it out quickly. */
export function StarMark({ pressed, onChange, label, className }: { pressed: boolean; onChange: (pressed: boolean) => void; label: string; className?: string }) {
  const id = useId();
  return (
    <button type="button" aria-pressed={pressed} aria-label={label} className={cx("starmark", className)} onClick={() => onChange(!pressed)}>
      <svg viewBox="0 0 24 24" aria-hidden>
        <clipPath id={id}><path d={STAR} /></clipPath>
        <path className="starmark__ghost" d={STAR} />
        <path className="starmark__hatch" clipPath={`url(#${id})`} pathLength={1} d={`M${HATCH}`} />
        <path className="starmark__line" pathLength={1} d={STAR} />
      </svg>
    </button>
  );
}
