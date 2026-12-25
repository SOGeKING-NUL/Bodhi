import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { paperFonts } from "./fonts";
import { Scissors, Staple } from "./pen";
import "./paper.css";

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

/** Where the paperwork begins. Sheets, stamps and handwriting only have their looks in here. */
export function Paper({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("t-paper", paperFonts, className)} {...rest} />;
}

export interface SheetProps extends HTMLAttributes<HTMLElement> {
  /** a plain sheet, the candidate's copy on tinted paper, or a notice on marigold paper */
  tone?: "white" | "copy" | "slip-paper";
  /** 1000px, or a small slip. Any other width: pass a max-w utility. */
  size?: "wide" | "slip";
  /** The edge it tears along. A `bottom` sheet followed by a `top` sheet share one perforation. */
  perforated?: "top" | "bottom";
  stapled?: boolean;
  /** degrees. Only slips are turned; sheets lie straight. */
  tilt?: number;
  as?: "section" | "div" | "article";
}

/** A piece of paper. It is cut, so its corners are square, whatever the panels round it do. */
export function Sheet({ tone = "white", size = "wide", perforated, stapled, tilt, as: Tag = "section", className, style, children, ...rest }: SheetProps) {
  return (
    <Tag className={cx("sheet", tone !== "white" && `sheet--${tone}`, size !== "wide" && `sheet--${size}`, perforated && `sheet--perf-${perforated}`, className)} style={tilt ? { ...style, rotate: `${tilt}deg` } : style} {...rest}>
      {perforated === "top" && <span className="sheet__scissors"><Scissors ink="current" size={18} /></span>}
      {stapled && <Staple className="sheet__staple" />}
      {children}
    </Tag>
  );
}

/** The printed bar that heads a section of a form. `aside` sits at the right in smaller caps. */
export function SectionBar({ children, aside, as: Tag = "h2", className }: { children: ReactNode; aside?: ReactNode; as?: "h1" | "h2" | "h3" | "div"; className?: string }) {
  return (
    <Tag className={cx("section-bar", className)}>
      <span>{children}</span>
      {aside && <span className="section-bar__aside">{aside}</span>}
    </Tag>
  );
}

/** A printed field label. With `hi` it is a bilingual pair, Hindi first: नाम / NAME. `no` is the field's number on the form. */
export function Label({ children, hi, no, className }: { children: ReactNode; hi?: string; no?: number | string; className?: string }) {
  return (
    <span className={cx("label", className)}>
      {no != null && <span className="label__no">{no}.</span>}
      {hi && <><span className="label__hi" lang="hi">{hi}</span>{" / "}</>}
      {children}
    </span>
  );
}

export interface LeadersProps {
  loading: boolean;
  /** the real content; it is typed over the dots when `loading` turns false */
  children?: ReactNode;
  /** room to keep while there is nothing to show, as a CSS length: "14ch" */
  width?: string;
  /** fill the line instead of sitting inline */
  block?: boolean;
}

/** An entry that is not known yet: dotted leaders (Name ..........) that it is typed over. Keep it mounted, so the handoff can play. */
export function Leaders({ loading, children, width, block }: LeadersProps) {
  return (
    <span className={cx("leaders", block && "leaders--block")} aria-busy={loading} style={width ? ({ "--w": width } as CSSProperties) : undefined}>
      {/* the content comes first so that its text, not the dots, sets the baseline of the line */}
      <span className="leaders__body">{children}</span>
      <span className="leaders__dots" aria-hidden />
    </span>
  );
}

/** A printed table of particulars, one typed entry to a box: the head of an evaluation sheet. */
export function Particulars({ children, className }: { children: ReactNode; className?: string }) {
  return <dl className={cx("grid border-l border-t border-[var(--form-rule)]", className)}>{children}</dl>;
}

export function Particular({ label, known = true, className, children }: { label: string; known?: boolean; className?: string; children: ReactNode }) {
  return (
    <div className={cx("min-w-0 border-b border-r border-[var(--form-rule)] px-3 pb-2 pt-2.5", className)}>
      <dt className="label">{label}</dt>
      <dd className="typed mt-1 [overflow-wrap:anywhere]"><Leaders block loading={!known}>{children}</Leaders></dd>
    </div>
  );
}
