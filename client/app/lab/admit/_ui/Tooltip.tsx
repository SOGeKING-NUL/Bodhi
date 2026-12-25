import { cloneElement, useId, type ReactElement } from "react";
import { cx } from "./cx";

/** A small typed slip that grows from the thing it describes, on hover and on focus. The child must be one focusable element. */
export function Tooltip({ text, side = "above", children, className }: { text: string; side?: "above" | "below"; children: ReactElement<{ "aria-describedby"?: string }>; className?: string }) {
  const id = useId();
  return (
    <span className={cx("tip", side === "below" && "tip--below", className)}>
      {cloneElement(children, { "aria-describedby": id })}
      <span id={id} role="tooltip" className="tip__body">{text}</span>
    </span>
  );
}
