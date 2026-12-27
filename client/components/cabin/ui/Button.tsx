import Link from "next/link";
import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";

export type ButtonKind = "primary" | "secondary" | "quiet" | "danger";
export type ButtonSize = "sm" | "md" | "lg";
/** How long the bar takes to reach the last number it was given (.c-btn-fill in theme.css). Wait this long after 1 before leaving it. */
export const FILL_MS = 340;

interface Look { kind?: ButtonKind; size?: ButtonSize; /** Fill the width of the parent. */ wide?: boolean; className?: string; children: ReactNode }

export interface ButtonProps extends Look, Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "className"> {
  /** The button flattens into a bar until this is false again. */
  busy?: boolean;
  /** 0 to 1 while busy. Leave out when the wait cannot be measured. */
  progress?: number;
  /** What the wait is, for screen readers: "Preparing your questions". */
  busyLabel?: string;
}

export function Button({ kind = "primary", size = "md", wide, className, children, busy, progress, busyLabel, onClick, ...rest }: ButtonProps) {
  const bar = busy ? { role: "progressbar", "aria-busy": true, "aria-label": busyLabel, "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": progress == null ? undefined : Math.round(progress * 100) } as const : {};
  return (
    <button type="button" {...rest} {...bar} onClick={busy ? undefined : onClick} className={`c-btn ${className ?? ""}`} data-kind={kind} data-size={size} data-wide={wide ? "" : undefined} style={{ "--p": progress ?? 0 } as CSSProperties}>
      <span className="c-btn-label">{children}</span>
      <span className="c-btn-fill" aria-hidden />
    </button>
  );
}

/** The same block as a link, for moving between screens. `prefetch={false}` on a page that is busy starting something: the next page is then not fetched just because the link is in view. */
export function ButtonLink({ href, prefetch, kind = "primary", size = "md", wide, className, children }: Look & { href: string; prefetch?: false }) {
  return (
    <Link href={href} prefetch={prefetch} className={`c-btn ${className ?? ""}`} data-kind={kind} data-size={size} data-wide={wide ? "" : undefined}>
      <span className="c-btn-label">{children}</span>
    </Link>
  );
}
