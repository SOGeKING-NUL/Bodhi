import type { ReactNode } from "react";
import { cx } from "./cx";

/** Which ink a stroke is drawn in. `current` takes the colour of the text around it. */
export type Ink = "pen" | "marker" | "form" | "stamp" | "steel" | "current";
export interface IconProps { size?: number; ink?: Ink; draw?: boolean; className?: string; title?: string }

function Stroke({ size = 20, ink = "pen", draw, className, title, w = 24, h = 24, children }: IconProps & { w?: number; h?: number; children: ReactNode }) {
  return (
    <svg className={cx("ink", ink !== "current" && `ink--${ink}`, draw && "ink--draw", className)} width={(size * w) / h} height={size} viewBox={`0 0 ${w} ${h}`}
      role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {children}
    </svg>
  );
}

// Each path carries pathLength 1 so `draw` can run the pen along it whatever its real length.
export const Tick = (p: IconProps) => <Stroke {...p}><path pathLength={1} d="M3.8 13.4c2.1 1.7 3.8 3.7 5.2 6.1C11.4 13 15.3 8 20.6 3.9" /></Stroke>;
export const Cross = (p: IconProps) => <Stroke {...p}><path pathLength={1} d="M5.3 4.8c4.2 4.4 8.6 9.1 13.3 14.5" /><path pathLength={1} d="M19 5c-4.9 4.5-9.4 9.2-13.9 14.1" /></Stroke>;
export const Ring = (p: IconProps) => <Stroke {...p}><path pathLength={1} d="M19.7 8.9C17.5 5 12.2 3.6 7.7 5.4 3.6 7 2.1 11.5 4.1 15.2c2 3.7 7.3 5 11.7 3.3 4.5-1.8 6-6.5 3.2-10.3-1-1.3-2.3-2.3-3.9-2.8" /></Stroke>;
export const Arrow = (p: IconProps) => <Stroke {...p}><path pathLength={1} d="M3.4 12.5c5.1-.7 10.7-.8 16.6-.3" /><path pathLength={1} d="M15.1 7c2 1.6 3.9 3.3 5.4 5.1-1.9 1.5-3.7 3.2-5.2 5.2" /></Stroke>;
export const ArrowCurve = (p: IconProps) => <Stroke {...p}><path pathLength={1} d="M3 5.5c5.8-.9 11.5 1.3 14.2 6.3.8 1.5 1.3 3.1 1.5 4.9" /><path pathLength={1} d="M14.3 13.2c1.3 1.5 2.8 2.8 4.3 3.9.9-1.7 1.7-3.4 2.2-5.2" /></Stroke>;
export const Paperclip = (p: IconProps) => <Stroke {...p}><path pathLength={1} d="M8.3 12.7l6.3-6.4c1.3-1.3 3.4-1.3 4.7 0s1.3 3.4 0 4.7l-8.3 8.4c-2 2-5.2 2-7.2 0s-2-5.2 0-7.2l7.9-8" /></Stroke>;
export const Scissors = (p: IconProps) => <Stroke {...p}><path pathLength={1} d="M8.6 7.2c0 1.7-1.3 3-2.9 3s-2.9-1.3-2.9-3 1.3-3 2.9-3 2.9 1.3 2.9 3z" /><path pathLength={1} d="M8.6 16.8c0 1.7-1.3 3-2.9 3s-2.9-1.3-2.9-3 1.3-3 2.9-3 2.9 1.3 2.9 3z" /><path pathLength={1} d="M7.9 9.1L21.2 18.4M7.9 14.9L21.2 5.6" /></Stroke>;
export const Star = (p: IconProps) => <Stroke {...p}><path pathLength={1} d="M12 2.9l2.7 6.1 6.5.6-4.9 4.4 1.5 6.5-5.8-3.5-5.7 3.5 1.5-6.5-5-4.4 6.6-.6z" /></Stroke>;
export const Caret = (p: IconProps) => <Stroke {...p}><path pathLength={1} d="M4.8 18.4c2.5-4.5 4.7-8.8 6.9-13.3 2.1 4.5 4.4 8.8 7.2 13.1" /></Stroke>;
export const Magnifier = (p: IconProps) => <Stroke {...p}><path pathLength={1} d="M15.7 10.1c0 3.1-2.5 5.6-5.6 5.6s-5.6-2.5-5.6-5.6 2.5-5.6 5.6-5.6 5.6 2.5 5.6 5.6z" /><path pathLength={1} d="M14.3 14.4c1.9 1.8 3.7 3.6 5.4 5.6" /></Stroke>;

/** A staple seen from above: the wire and its two bent ends. */
export const Staple = ({ size = 9, ...p }: IconProps) => <Stroke ink="steel" {...p} size={size} w={28} h={9}><path strokeWidth={2.2} d="M2.5 7V3h23v4" /></Stroke>;

/** A gem paperclip, upright, for clipping one sheet to another. */
export const Clip = ({ size = 64, ...p }: IconProps) => <Stroke ink="steel" {...p} size={size} w={28} h={72}><path strokeWidth={2} d="M10 22v33a4.5 4.5 0 0 0 9 0V13.5a7.5 7.5 0 0 0-15 0V58a10 10 0 0 0 20 0V24" /></Stroke>;

/** A drawing pin from above. Filled, because it is a thing on the desk and not a pen mark. */
export function Pin({ size = 22, className }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <ellipse cx="13.5" cy="14.5" rx="7.5" ry="6.5" fill="rgb(var(--b-shade) / .2)" />
      <circle cx="12" cy="11.5" r="7.5" fill="var(--marker)" />
      <circle cx="12" cy="11.5" r="3.2" fill="rgb(var(--b-shade) / .22)" />
      <path d="M7.3 9.3c.8-1.7 2.3-2.8 4.1-3.1" fill="none" stroke="color-mix(in srgb, white 75%, transparent)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
