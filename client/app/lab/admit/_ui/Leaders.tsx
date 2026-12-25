import type { CSSProperties, ReactNode } from "react";
import { cx } from "./cx";

export interface LeadersProps {
  loading: boolean;
  /** the real content; it is typed over the dots when `loading` turns false */
  children?: ReactNode;
  /** room to keep while there is nothing to show, as a CSS length: "14ch" */
  width?: string;
  /** fill the line instead of sitting inline */
  block?: boolean;
  className?: string;
}

/** Pattern 5, the skeleton of this direction: dotted leaders (Name ..........) that the content is typed over. Keep it mounted across the load so the handoff can play. */
export function Leaders({ loading, children, width, block, className }: LeadersProps) {
  return (
    <span className={cx("leaders", block && "leaders--block", className)} aria-busy={loading} style={width ? ({ "--w": width } as CSSProperties) : undefined}>
      {/* the content comes first so that its text, not the dots, sets the baseline of the line */}
      <span className="leaders__body">{children}</span>
      <span className="leaders__dots" aria-hidden />
    </span>
  );
}
