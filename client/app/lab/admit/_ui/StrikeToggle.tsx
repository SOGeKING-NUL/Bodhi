"use client";

import { cx } from "./cx";

export interface StrikeToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** what is being switched, for a screen reader: "Camera" */
  label: string;
  yes?: string;
  no?: string;
  /** the printed instruction beside it; pass "" to leave it out */
  note?: string;
  disabled?: boolean;
  className?: string;
}

const LINE = "M1 6.2C22 3.4 54 7.9 99 4.1";

/** Pattern 1, the on/off of this direction: YES / NO, and you strike out whichever does not apply. */
export function StrikeToggle({ checked, onChange, label, yes = "Yes", no = "No", note = "Strike out whichever does not apply", disabled, className }: StrikeToggleProps) {
  const word = (text: string, struck: boolean) => (
    <span className="strike__word" data-struck={struck || undefined}>
      {text}
      <svg className="strike__line" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden><path vectorEffect="non-scaling-stroke" d={LINE} /></svg>
    </span>
  );
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} className={cx("strike", className)} onClick={() => onChange(!checked)}>
      <span className="strike__pair">{word(yes, !checked)}<span className="strike__slash">/</span>{word(no, checked)}</span>
      {note && <span className="strike__note">{note}</span>}
    </button>
  );
}
