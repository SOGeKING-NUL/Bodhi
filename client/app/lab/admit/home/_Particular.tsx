import type { ReactNode } from "react";
import { cx, Leaders } from "../_ui";

/** A printed table of particulars, one typed entry to a box: the head of the candidate's file and of an evaluation sheet. */
export function Particulars({ children, className }: { children: ReactNode; className?: string }) {
  return <dl className={cx("grid border-l border-t border-[var(--form-rule)]", className)}>{children}</dl>;
}

export function Particular({ label, known, className, children }: { label: string; known: boolean; className?: string; children: ReactNode }) {
  return (
    <div className={cx("min-w-0 border-b border-r border-[var(--form-rule)] px-3 pb-2 pt-2.5", className)}>
      <dt className="label">{label}</dt>
      <dd className="typed mt-1 [overflow-wrap:anywhere]"><Leaders block loading={!known}>{children}</Leaders></dd>
    </div>
  );
}
