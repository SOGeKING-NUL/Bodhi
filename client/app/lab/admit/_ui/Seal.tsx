import { useId } from "react";
import { cx } from "./cx";

export interface SealProps {
  /** set around the top of the ring, and the source of the initials */
  name: string;
  /** set around the bottom of the ring (96px and up) */
  title?: string;
  size?: 40 | 64 | 96 | 160;
  initials?: string;
  tone?: "stamp" | "marker" | "print";
  /** initials only, for the candidates in a group discussion */
  plain?: boolean;
  /** a dashed, empty circle with `name` printed in it: the seat that is yours */
  empty?: boolean;
  /** Read out as an image. Leave unset when the name is printed beside the seal. */
  alt?: string;
  className?: string;
}

const initialsOf = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

/** A panel member's round rubber-stamp seal. */
export function Seal({ name, title, size = 64, initials, tone = "stamp", plain, empty, alt, className }: SealProps) {
  const id = useId();
  const lettered = !plain && !empty && size >= 64;
  const frame = { className: cx("seal", tone !== "stamp" && `seal--${tone}`, className), width: size, height: size, viewBox: "0 0 200 200", role: alt ? "img" : undefined, "aria-label": alt, "aria-hidden": alt ? undefined : true } as const;

  if (empty) {
    return (
      <svg {...frame}>
        <circle cx="100" cy="100" r="94" fill="none" stroke="var(--print-3)" strokeWidth={size < 64 ? 7 : 4} strokeDasharray="14 12" />
        <text className="seal__you" x="100" y="100" dy=".36em" textAnchor="middle" style={size < 64 ? { fontSize: 58 } : undefined}>{name}</text>
      </svg>
    );
  }
  return (
    <svg {...frame}>
      <g fill="none" stroke="currentColor">
        <circle cx="100" cy="100" r="95" strokeWidth={size < 64 ? 8 : 5} />
        {lettered ? <><circle cx="100" cy="100" r="87.5" strokeWidth="1.5" /><circle cx="100" cy="100" r="59" strokeWidth="2.5" /></> : <circle cx="100" cy="100" r="80" strokeWidth={size < 64 ? 3 : 2} />}
      </g>
      {lettered && (
        <>
          <path id={`${id}t`} d="M31 100a69 69 0 0 1 138 0" fill="none" />
          <path id={`${id}b`} d="M20 100a80 80 0 0 0 160 0" fill="none" />
          <text className="seal__around" textAnchor="middle"><textPath href={`#${id}t`} startOffset="50%">{name}</textPath></text>
          {title && size >= 96
            ? <text className="seal__around" textAnchor="middle"><textPath href={`#${id}b`} startOffset="50%">{title}</textPath></text>
            : <path d="M58 150.5a77 77 0 0 0 84 0" fill="none" stroke="currentColor" strokeWidth="4" strokeDasharray=".1 12" strokeLinecap="round" />}
          <g fill="currentColor"><circle cx="26.5" cy="108" r="3.2" /><circle cx="173.5" cy="108" r="3.2" /></g>
        </>
      )}
      <text className="seal__initials" x="100" y="100" dy=".355em" textAnchor="middle" style={lettered ? undefined : { fontSize: size < 64 ? 84 : 76 }}>{initials ?? initialsOf(name)}</text>
    </svg>
  );
}
