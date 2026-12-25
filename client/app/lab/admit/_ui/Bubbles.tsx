"use client";

import { useId, type ReactNode } from "react";
import { cx } from "./cx";

export interface BubbleProps {
  /** the letter printed in the circle */
  letter: string;
  name: string;
  value: string;
  checked: boolean;
  onChange: (value: string) => void;
  disabled?: boolean;
  /** a full-width ruled row, for options that carry more than a word (the panel members) */
  row?: boolean;
  children: ReactNode;
  className?: string;
}

/** One circle of an answer sheet. Choosing it darkens the circle with pencil strokes. Use Bubbles unless the row needs its own layout. */
export function Bubble({ letter, name, value, checked, onChange, disabled, row, children, className }: BubbleProps) {
  return (
    <label className={cx("bubble", row && "bubble--row", className)}>
      <input type="radio" name={name} value={value} checked={checked} disabled={disabled} onChange={() => onChange(value)} />
      <svg className="bubble__o" viewBox="0 0 26 26" aria-hidden>
        <circle className="bubble__ring" cx="13" cy="13" r="11.2" />
        <text className="bubble__letter" x="13" y="17.4">{letter}</text>
        <path className="bubble__fill" pathLength={1} d="M7.5 7 10.5 4.5 4.8 11.5 15 4.2 4 16.5 19 5.5 5.5 20 21.5 8.5 9 22 22.3 12.5 13.5 22.6 21.5 17 18.5 20.5" />
      </svg>
      <span className="bubble__text">{children}</span>
    </label>
  );
}

export interface BubblesProps<T extends string> {
  /** names the group for a screen reader: the id of its printed label, or a plain string */
  labelledBy?: string;
  label?: string;
  value: T | null;
  onChange: (value: T) => void;
  options: readonly { value: T; label: ReactNode; note?: ReactNode }[];
  layout?: "row" | "stack";
  /** for example "Darken one circle." */
  caption?: string;
  className?: string;
}

/** The choice control: a row of an answer sheet, lettered A, B, C, D. Arrow keys move between circles. */
export function Bubbles<T extends string>({ labelledBy, label, value, onChange, options, layout = "row", caption, className }: BubblesProps<T>) {
  const name = useId();
  return (
    <div role="radiogroup" aria-labelledby={labelledBy} aria-label={label} className={cx("bubbles", layout === "stack" && "bubbles--stack", className)}>
      {options.map((o, i) => (
        <Bubble key={o.value} letter={"ABCDEFGH"[i]} name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)}>
          {o.label}{o.note && <span className="bubble__note">{o.note}</span>}
        </Bubble>
      ))}
      {caption && <p className="bubbles__caption">{caption}</p>}
    </div>
  );
}
