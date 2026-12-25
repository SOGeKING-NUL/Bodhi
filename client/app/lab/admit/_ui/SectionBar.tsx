import type { ReactNode } from "react";
import { cx } from "./cx";

/** The printed bar that heads a section of a form. `aside` sits at the right in smaller caps. */
export function SectionBar({ children, aside, as: Tag = "h2", className }: { children: ReactNode; aside?: ReactNode; as?: "h1" | "h2" | "h3" | "div"; className?: string }) {
  return (
    <Tag className={cx("section-bar", className)}>
      <span>{children}</span>
      {aside && <span className="section-bar__aside">{aside}</span>}
    </Tag>
  );
}
