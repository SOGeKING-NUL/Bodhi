import Link from "next/link";
import type { ButtonHTMLAttributes, MouseEvent, ReactNode } from "react";
import { cx } from "./cx";

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> {
  /** primary is the stamp button; quiet is a pen link; danger is the red outline */
  variant?: "primary" | "secondary" | "quiet" | "danger";
  /** 36, 44 or 56px tall */
  size?: "sm" | "md" | "lg";
  full?: boolean;
  /** renders a link that looks the same */
  href?: string;
  /** 0 to 100. While set, the button is a ticket strip filling up (see Progress, which drives this). */
  progress?: number;
  /** what the strip says while it fills, for example "Preparing your questions" */
  busyLabel?: string;
  onClick?: (e: MouseEvent<HTMLElement>) => void;
  children: ReactNode;
}

export function Button({ variant = "primary", size = "md", full, href, progress, busyLabel, className, children, disabled, onClick, type = "button", ...rest }: ButtonProps) {
  const busy = progress != null;
  const pct = Math.round(Math.min(100, Math.max(0, progress ?? 0)));
  const cls = cx("btn", `btn--${variant}`, size !== "md" && `btn--${size}`, full && "btn--full", className);
  const face = (
    <span className="btn__face">
      {busyLabel && <span className="btn__fill" style={{ transform: `translateX(${pct - 100}%)` }} />}
      <span className="btn__label">{children}</span>
      {busyLabel && (
        <span className="btn__busy" role="progressbar" aria-label={busyLabel} aria-valuemin={0} aria-valuemax={100} aria-valuenow={busy ? pct : undefined} aria-hidden={!busy}>
          {busyLabel}<span className="btn__pct">{pct}%</span>
        </span>
      )}
      {variant === "quiet" && <svg className="btn__underline" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden><path vectorEffect="non-scaling-stroke" d="M1 4.2c13-2.3 29-2.9 47-1.7 18 1.2 35 .7 51-1.3" /></svg>}
    </span>
  );
  if (href && !disabled && !busy) return <Link href={href} className={cls} onClick={onClick} aria-label={rest["aria-label"]}>{face}</Link>;
  return (
    <button {...rest} type={type} className={cls} disabled={disabled} data-busy={busy || undefined} aria-disabled={busy || undefined} onClick={busy ? undefined : onClick}>
      {face}
    </button>
  );
}
