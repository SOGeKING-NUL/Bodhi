"use client";

import type { ReactNode } from "react";

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Visible text beside the switch. */
  label: ReactNode;
  /** Put the text after the switch instead of before it. */
  labelAfter?: boolean;
  disabled?: boolean;
}

/** House pattern 1: the knob stretches as it slides and lands round. */
export function Toggle({ checked, onChange, label, labelAfter, disabled }: ToggleProps) {
  return (
    <label className="c-toggle" data-after={labelAfter ? "" : undefined} data-disabled={disabled ? "" : undefined}>
      <span className="c-toggle-label">{label}</span>
      <button type="button" role="switch" aria-checked={checked} disabled={disabled} className="c-toggle-track" onClick={() => onChange(!checked)}><span /></button>
    </label>
  );
}
