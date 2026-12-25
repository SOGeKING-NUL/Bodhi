"use client";

import { useEffect, useRef } from "react";
import { reducedMotion } from "../../session/useMedia";

/* Three lines of handwriting nobody can read: words as runs of small strokes, one height to a letter. */
const WORDS = [[5, 3, 7, 2, 6, 4], [4, 6, 3, 5, 3], [7, 2, 5]];
const TALL = [9, 8, 20, 10, 8, 22, 9, 11, 8, 18, 10];
const LINES = WORDS.map((words, row) => {
  let d = "", n = row * 3;
  for (const letters of words) {
    d += d ? `m17 0` : `M4 ${34 + row * 46}`;
    for (let i = 0; i < letters; i++, n++) { const h = TALL[n % TALL.length]; d += `c3 ${-h * 0.3} 7 ${-h} 9 ${-h}c2 0 -3 ${h} 1 ${h}c2 0 3 -2 5 -3l0 3`; }
  }
  return d;
}).join("");
const WRITE_MS = 6400;

/** The interviewer's remarks being written, and the pen that writes them: the one thing that moves while a report is made. */
export function PenLines() {
  const line = useRef<SVGPathElement>(null), pen = useRef<SVGGElement>(null);
  useEffect(() => {
    const path = line.current, nib = pen.current;
    if (!path || !nib) return;
    const all = path.getTotalLength(), start = performance.now();
    path.style.strokeDasharray = String(all);
    const to = (part: number) => {
      const p = path.getPointAtLength(all * part);
      path.style.strokeDashoffset = String(all * (1 - part));
      nib.setAttribute("transform", `translate(${p.x} ${p.y})`);
    };
    if (reducedMotion()) return to(0.6);
    let frame = requestAnimationFrame(function step(now) {
      const part = Math.min(1, (now - start) / WRITE_MS);
      to(part);
      if (part < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <svg className="ev-pen" viewBox="0 0 620 150" aria-hidden>
      <path ref={line} d={LINES} fill="none" stroke="var(--marker)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <g ref={pen}>
        <path d="M10 6 L128 -64 l10 14 L22 18 Z" fill="rgb(var(--b-shade) / .16)" />
        <path d="M0 0 L9 -14 L18 -2 Z" fill="var(--s-metal)" />
        <path d="M9 -14 L112 -84 L122 -70 L18 -2 Z" fill="var(--form)" />
        <path d="M112 -84 l14 -9 q9 -1 9 9 l-13 14 Z" fill="var(--s-metal)" />
      </g>
    </svg>
  );
}
