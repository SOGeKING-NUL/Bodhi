import type { CSSProperties, ReactNode } from "react";
import { cx } from "./cx";

export interface StampProps {
  children: ReactNode;
  /** degrees */
  tilt?: number;
  tone?: "stamp" | "alert";
  size?: "sm" | "md" | "lg";
  /** comes down onto the paper as it appears; under reduced motion it simply appears */
  land?: boolean;
  className?: string;
}

/** A rubber stamp. At most two on a screen. */
export function Stamp({ children, tilt = -6, tone = "stamp", size = "md", land, className }: StampProps) {
  return (
    <span className={cx("stamp", tone === "alert" && "stamp--alert", size !== "md" && `stamp--${size}`, land && "stamp--land", className)} style={{ "--tilt": `${tilt}deg` } as CSSProperties}>
      {children}
    </span>
  );
}
