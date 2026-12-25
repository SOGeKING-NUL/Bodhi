"use client";

import { useId } from "react";

const HEART = "M16 27.5 C7 21.5 3 16.6 3 11.4 C3 7.3 6.1 4.5 9.7 4.5 C12.4 4.5 14.7 6 16 8.2 C17.3 6 19.6 4.5 22.3 4.5 C25.9 4.5 29 7.3 29 11.4 C29 16.6 25 21.5 16 27.5 Z";

/** House pattern 10: the heart fills from the bottom like a glass, sloshes once and settles. */
export function LiquidHeart({ pressed, onChange, label = "Save" }: { pressed: boolean; onChange: (pressed: boolean) => void; label?: string }) {
  const clip = useId();
  return (
    <button type="button" className="c-heart" aria-pressed={pressed} aria-label={label} onClick={() => onChange(!pressed)}>
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden>
        <clipPath id={clip}><path d={HEART} /></clipPath>
        <g clipPath={`url(#${clip})`}>
          <g className="c-heart-liquid">
            <path className="c-heart-wave" d="M-32 6 Q-24 1 -16 6 T0 6 T16 6 T32 6 T48 6 T64 6 V40 H-32 Z" />
          </g>
        </g>
        <path d={HEART} fill="none" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
