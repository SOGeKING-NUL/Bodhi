import type { CSSProperties, HTMLAttributes } from "react";
import { cx } from "./cx";
import { Clip, Pin, Scissors, Staple } from "./Icons";

export interface SheetProps extends HTMLAttributes<HTMLElement> {
  /** a plain sheet, the candidate's copy on green paper, or a notice slip on marigold paper */
  tone?: "white" | "copy" | "slip-paper";
  /** 1000px, 640px, or a small slip. Any other width: pass a max-w utility. */
  size?: "wide" | "narrow" | "slip";
  /** The edge it tears along. A `bottom` sheet followed by a `top` sheet share one perforation. */
  perforated?: "top" | "bottom";
  /** two holes at the left edge, for ledger sheets */
  punched?: boolean;
  clipped?: boolean;
  stapled?: boolean;
  pinned?: boolean;
  /** degrees. Only slips are turned; sheets lie straight. */
  tilt?: number;
  as?: "section" | "div" | "article" | "aside";
}

/** A piece of paper lying on the desk. Everything in this direction sits on one. */
export function Sheet({ tone = "white", size = "wide", perforated, punched, clipped, stapled, pinned, tilt, as: Tag = "section", className, style, children, ...rest }: SheetProps) {
  const turned: CSSProperties | undefined = tilt ? { ...style, rotate: `${tilt}deg` } : style;
  return (
    <Tag className={cx("sheet", tone !== "white" && `sheet--${tone}`, size !== "wide" && `sheet--${size}`, perforated && `sheet--perf-${perforated}`, punched && "sheet--punched", pinned && "sheet--pinned", className)} style={turned} {...rest}>
      {perforated === "top" && <span className="sheet__scissors"><Scissors ink="current" size={18} /></span>}
      {clipped && <Clip className="sheet__clip" />}
      {stapled && <Staple className="sheet__staple" />}
      {pinned && <Pin className="sheet__pin" />}
      {children}
    </Tag>
  );
}
