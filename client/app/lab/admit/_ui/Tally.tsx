import { cx } from "./cx";

const LEAN = [0.9, -0.7, 0.5, -1];

/** Tally marks for a count: four strokes and a slash for every five. */
export function Tally({ count, label, className }: { count: number; label?: string; className?: string }) {
  const n = Math.max(0, Math.round(count));
  const groups = Array.from({ length: Math.ceil(n / 5) }, (_, g) => Math.min(5, n - g * 5));
  return (
    <span className={cx("tally", className)} role="img" aria-label={label ?? String(n)}>
      {n === 0 && <span className="typed" aria-hidden>nil</span>}
      {groups.map((marks, g) => (
        <svg key={g} viewBox="0 0 30 24" aria-hidden>
          {LEAN.slice(0, Math.min(4, marks)).map((lean, i) => <path key={i} d={`M${5 + i * 6.5 + lean} 3.2L${5 + i * 6.5 - lean} 20.8`} />)}
          {marks === 5 && <path d="M1.5 17.5C10 13.5 19 9.5 28.5 5.5" />}
        </svg>
      ))}
    </span>
  );
}
