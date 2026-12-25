"use client";

import type { ReactNode } from "react";
import { cx } from "./cx";

export interface SwitchProps { checked: boolean; onChange: (checked: boolean) => void; children: ReactNode; disabled?: boolean; className?: string }

/** Pattern 1, compact: an inked block that stretches as it slides. For the live room (mute). */
export function Switch({ checked, onChange, children, disabled, className }: SwitchProps) {
  return (
    <button type="button" role="switch" aria-checked={checked} disabled={disabled} className={cx("switch", className)} onClick={() => onChange(!checked)}>
      <span className="switch__track" aria-hidden><span className="switch__block" /></span>
      <span className="label">{children}</span>
    </button>
  );
}
