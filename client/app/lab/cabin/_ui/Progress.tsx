import type { CSSProperties } from "react";

/** A green bar in a trough. Give `value` from 0 to 1, or leave it out while the wait cannot be measured. */
export function Progress({ value, label }: { value?: number; label: string }) {
  return (
    <span className="c-progress" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value == null ? undefined : Math.round(value * 100)}>
      <span style={{ "--p": value ?? 0 } as CSSProperties} />
    </span>
  );
}
