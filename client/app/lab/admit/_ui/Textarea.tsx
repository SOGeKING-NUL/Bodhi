import { useId, type ReactNode, type TextareaHTMLAttributes } from "react";
import { cx } from "./cx";
import { Label } from "./Label";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> { label: ReactNode; hi?: string; no?: number; hint?: ReactNode; error?: string }

/** Ruled lines to write on. */
export function Textarea({ label, hi, no, hint, error, className, id, rows = 5, ...area }: TextareaProps) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className={cx("field", className)}>
      <Label htmlFor={fid} hi={hi} no={no}>{label}</Label>
      <textarea {...area} id={fid} rows={rows} className="field__input" aria-invalid={error ? true : undefined} aria-describedby={cx(hint != null && `${fid}-hint`, error && `${fid}-err`) || undefined} />
      {hint != null && <p id={`${fid}-hint`} className="field__hint">{hint}</p>}
      {error && <p id={`${fid}-err`} className="field__error" role="alert">{error}</p>}
    </div>
  );
}
