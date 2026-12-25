import { cloneElement, useId, type ReactElement } from "react";

/** A short label that grows out of the thing it describes, on hover and on keyboard focus. */
export function Tooltip({ text, side = "top", children }: { text: string; side?: "top" | "bottom"; children: ReactElement<{ "aria-describedby"?: string }> }) {
  const id = useId();
  return (
    <span className="c-tip" data-side={side}>
      {cloneElement(children, { "aria-describedby": id })}
      <span id={id} role="tooltip" className="c-tip-bubble">{text}</span>
    </span>
  );
}
