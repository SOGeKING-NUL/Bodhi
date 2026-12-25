import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cx } from "./cx";
import { Label } from "./Label";

export interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: ReactNode;
  /** the Hindi half of a bilingual label; main fields only */
  hi?: string;
  /** the field's number on the form */
  no?: number;
  hint?: ReactNode;
  /** the examiner's remark under the line */
  error?: string;
  /** suggestions, as a native datalist */
  options?: readonly string[];
}

/** A ruled line on a form. What you type is in your own ink. */
export function Field({ label, hi, no, hint, error, options, className, id, ...input }: FieldProps) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className={cx("field", className)}>
      <Label htmlFor={fid} hi={hi} no={no}>{label}</Label>
      <input {...input} id={fid} className="field__input" list={options ? `${fid}-list` : undefined} aria-invalid={error ? true : undefined}
        aria-describedby={cx(hint != null && `${fid}-hint`, error && `${fid}-err`) || undefined} />
      {options && <datalist id={`${fid}-list`}>{options.map((o) => <option key={o} value={o} />)}</datalist>}
      {hint != null && <p id={`${fid}-hint`} className="field__hint">{hint}</p>}
      {error && <p id={`${fid}-err`} className="field__error" role="alert">{error}</p>}
    </div>
  );
}
