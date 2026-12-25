import { useId, type CSSProperties, type InputHTMLAttributes, type ReactNode } from "react";
import { cx } from "./cx";
import { Label } from "./Label";

export interface CombFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: ReactNode;
  hi?: string;
  no?: number;
  hint?: ReactNode;
  error?: string;
  /** how many boxes, at most 20 */
  boxes?: number;
}

/** One box per character, for short entries such as a name. On a phone it is a ruled line. */
export function CombField({ label, hi, no, hint, error, boxes = 20, className, id, ...input }: CombFieldProps) {
  const auto = useId();
  const fid = id ?? auto;
  const n = Math.min(20, boxes);
  return (
    <div className={cx("field", className)}>
      <Label htmlFor={fid} hi={hi} no={no}>{label}</Label>
      <input autoComplete="off" spellCheck={false} {...input} id={fid} maxLength={n} className="comb" style={{ "--n": n } as CSSProperties} aria-invalid={error ? true : undefined}
        aria-describedby={cx(hint != null && `${fid}-hint`, error && `${fid}-err`) || undefined} />
      {hint != null && <p id={`${fid}-hint`} className="field__hint">{hint}</p>}
      {error && <p id={`${fid}-err`} className="field__error" role="alert">{error}</p>}
    </div>
  );
}
