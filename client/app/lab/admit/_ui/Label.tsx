import type { ReactNode } from "react";
import { cx } from "./cx";

/** A printed field label. With `hi` it is a bilingual pair, Hindi first: नाम / NAME. `no` is the field's number on the form. */
export function Label({ children, hi, no, htmlFor, id, className }: { children: ReactNode; hi?: string; no?: number | string; htmlFor?: string; id?: string; className?: string }) {
  const Tag = htmlFor ? "label" : "span";
  return (
    <Tag className={cx("label", className)} htmlFor={htmlFor} id={id}>
      {no != null && <span className="label__no">{no}.</span>}
      {hi && <><span className="label__hi" lang="hi">{hi}</span>{" / "}</>}
      {children}
    </Tag>
  );
}
