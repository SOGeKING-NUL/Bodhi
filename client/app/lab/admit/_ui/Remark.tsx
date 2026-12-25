import type { ReactNode } from "react";
import { cx } from "./cx";
import { ArrowCurve } from "./Icons";

/** The examiner's pen: a remark in the margin, with an arrow to what it is about if asked. `wrong` is for errors, not for marks. */
export function Remark({ children, arrow, wrong, tilt = -2, className }: { children: ReactNode; arrow?: boolean; wrong?: boolean; tilt?: number; className?: string }) {
  return (
    <span className={cx("hand", wrong ? "hand--alert" : "hand--marker", className)} style={{ rotate: `${tilt}deg` }}>
      {children}
      {arrow && <ArrowCurve ink="marker" size={26} className="remark__arrow" />}
    </span>
  );
}
