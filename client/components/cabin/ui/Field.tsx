import { useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";

interface Frame { label: string; /** Shown after the label: "optional". */ note?: string; hint?: string; error?: string }
type Wiring = { id: string; "aria-describedby"?: string; "aria-invalid"?: true };

/** Label above, control below, then a hint or an error. Use it directly to wrap anything that is not a text input. */
export function Field({ label, note, hint, error, children }: Frame & { children: (wiring: Wiring) => ReactNode }) {
  const id = useId();
  const sub = error || hint;
  return (
    <div className="c-field">
      <label htmlFor={id}>{label}{note && <span> {note}</span>}</label>
      {children({ id, "aria-describedby": sub ? `${id}-sub` : undefined, "aria-invalid": error ? true : undefined })}
      {sub && <p id={`${id}-sub`} className="c-field-sub" data-error={error ? "" : undefined} role={error ? "alert" : undefined}>{sub}</p>}
    </div>
  );
}

export function TextField({ label, note, hint, error, className, ...input }: Frame & InputHTMLAttributes<HTMLInputElement>) {
  return <Field label={label} note={note} hint={hint} error={error}>{(w) => <input {...input} {...w} className={`c-input ${className ?? ""}`} />}</Field>;
}

export function TextArea({ label, note, hint, error, className, rows = 5, ...area }: Frame & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <Field label={label} note={note} hint={hint} error={error}>{(w) => <textarea {...area} {...w} rows={rows} className={`c-input c-textarea ${className ?? ""}`} />}</Field>;
}

/** A text field that suggests from a list and still takes anything typed. */
export function Combobox({ label, note, hint, error, options, className, ...input }: Frame & InputHTMLAttributes<HTMLInputElement> & { options: readonly string[] }) {
  const list = useId();
  return (
    <Field label={label} note={note} hint={hint} error={error}>
      {(w) => (
        <>
          <input {...input} {...w} list={list} autoComplete="off" className={`c-input ${className ?? ""}`} />
          <datalist id={list}>{options.map((o) => <option key={o} value={o} />)}</datalist>
        </>
      )}
    </Field>
  );
}
