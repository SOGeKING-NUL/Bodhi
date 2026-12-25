import type { CSSProperties, ReactNode } from "react";

/* What is done to a form by hand: strokes, marks, tallies, stamps and signatures. All in the one ink. */

/** Which ink a stroke is drawn in. `current` takes the colour of the text around it. */
interface StrokeProps { size?: number; ink?: "pen" | "marker" | "steel" | "current"; className?: string; /** What it means, when nothing beside it says so. */ title?: string }

function Stroke({ size = 20, ink = "pen", className = "", title, w = 24, h = 24, children }: StrokeProps & { w?: number; h?: number; children: ReactNode }) {
  return (
    <svg className={`ink ${ink === "current" ? "" : `ink--${ink}`} ${className}`} width={(size * w) / h} height={size} viewBox={`0 0 ${w} ${h}`}
      role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {children}
    </svg>
  );
}

export const Tick = (p: StrokeProps) => <Stroke {...p}><path d="M3.8 13.4c2.1 1.7 3.8 3.7 5.2 6.1C11.4 13 15.3 8 20.6 3.9" /></Stroke>;
export const Cross = (p: StrokeProps) => <Stroke {...p}><path d="M5.3 4.8c4.2 4.4 8.6 9.1 13.3 14.5" /><path d="M19 5c-4.9 4.5-9.4 9.2-13.9 14.1" /></Stroke>;
export const Scissors = (p: StrokeProps) => <Stroke {...p}><path d="M8.6 7.2c0 1.7-1.3 3-2.9 3s-2.9-1.3-2.9-3 1.3-3 2.9-3 2.9 1.3 2.9 3z" /><path d="M8.6 16.8c0 1.7-1.3 3-2.9 3s-2.9-1.3-2.9-3 1.3-3 2.9-3 2.9 1.3 2.9 3z" /><path d="M7.9 9.1L21.2 18.4M7.9 14.9L21.2 5.6" /></Stroke>;
/** A staple seen from above: the wire and its two bent ends. */
export const Staple = ({ size = 9, ...p }: StrokeProps) => <Stroke ink="steel" {...p} size={size} w={28} h={9}><path strokeWidth={2.2} d="M2.5 7V3h23v4" /></Stroke>;

/** The marks: a handwritten number with a ring round it, and "/ 100" printed beside it. With `draw` the ring draws itself once. */
export function Marks({ value, outOf = 100, size = "lg", draw }: { value: number; outOf?: number; size?: "sm" | "lg"; draw?: boolean }) {
  return (
    <span className={`marks ${size === "sm" ? "marks--sm" : ""} ${draw ? "marks--draw" : ""}`} role="img" aria-label={`${Math.round(value)} out of ${outOf}`}>
      <span className="marks__ringed" aria-hidden>
        {Math.round(value)}
        <svg className="marks__ring" viewBox="0 0 120 80" preserveAspectRatio="none">
          <path pathLength={1} d="M97 15C79 3 41 2 21 15 4 26 3 52 21 64c20 13 58 13 79 1 18-11 21-37 5-50C97 9 85 5 71 4" />
        </svg>
      </span>
      <span className="marks__of" aria-hidden>/ {outOf}</span>
    </span>
  );
}

export interface StampProps {
  children: ReactNode;
  /** degrees */
  tilt?: number;
  size?: "sm" | "md" | "lg";
  /** comes down onto the paper as it appears; under reduced motion it simply appears */
  land?: boolean;
  className?: string;
}

/** A rubber stamp. The same ink for every band: the word carries the difference. At most two on a screen. */
export function Stamp({ children, tilt = -6, size = "md", land, className = "" }: StampProps) {
  return <span className={`stamp ${size === "md" ? "" : `stamp--${size}`} ${land ? "stamp--land" : ""} ${className}`} style={{ "--tilt": `${tilt}deg` } as CSSProperties}>{children}</span>;
}

const LEAN = [0.9, -0.7, 0.5, -1];

/** Tally marks for a count: four strokes and a slash for every five. */
export function Tally({ count, label }: { count: number; label?: string }) {
  const n = Math.max(0, Math.round(count));
  const groups = Array.from({ length: Math.ceil(n / 5) }, (_, g) => Math.min(5, n - g * 5));
  return (
    <span className="tally" role="img" aria-label={label ?? String(n)}>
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

/** A signature, written on a line. Left without a name it is a scrawl nobody can read, as official ones are. */
export function Signature({ name }: { name?: string }) {
  if (name) return <span key={name} className="sig sig--draw">{name}</span>;
  return (
    <span className="sig sig--print">
      <svg className="ink h-[1.7em]! w-auto!" viewBox="0 0 168 52" aria-hidden>
        <path d="M6 36c6-15 13-28 18-27 5 1-4 24 0 26 5 2 9-17 15-18 4-1 0 15 5 16 5 1 8-13 13-14 4-1 2 11 6 12 6 1 11-10 18-12 8-2 14 6 25 4 13-2 24-10 44-9" />
        <path d="M22 46c32-5 74-6 126-3" />
      </svg>
    </span>
  );
}
