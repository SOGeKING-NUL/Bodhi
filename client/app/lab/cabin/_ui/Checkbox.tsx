import type { InputHTMLAttributes, ReactNode } from "react";

export function Checkbox({ label, className, ...input }: { label: ReactNode } & Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  return (
    <label className={`c-check ${className ?? ""}`}>
      <input type="checkbox" {...input} />
      <span className="c-check-box" aria-hidden><svg viewBox="0 0 16 16"><path d="M3.4 8.4 L6.7 11.6 L12.6 4.8" /></svg></span>
      <span>{label}</span>
    </label>
  );
}
