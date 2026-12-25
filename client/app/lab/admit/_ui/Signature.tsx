import { cx } from "./cx";

export interface SignatureProps {
  /** written in Kalam; leave empty and set `scrawl` for a drawn, unreadable signature */
  name?: string;
  scrawl?: boolean;
  ink?: "pen" | "marker" | "print";
  size?: "sm" | "md";
  /** writes itself once, left to right */
  draw?: boolean;
  /** 0 to 1: how much has been written so far, for a signature that follows a hold */
  progress?: number;
  className?: string;
}

/** A signature. The candidate and the panel sign in the text colour; `marker` is the examiner signing a mark. */
export function Signature({ name, scrawl, ink = "pen", size = "md", draw, progress, className }: SignatureProps) {
  const written = progress == null ? undefined : { clipPath: `inset(-30% ${Math.round((1 - Math.min(1, Math.max(0, progress))) * 105) - 5}% -30% -5%)` };
  return (
    <span className={cx("sig", ink !== "pen" && `sig--${ink}`, size === "sm" && "sig--sm", draw && "sig--draw", className)} style={written}>
      {scrawl ? (
        <svg className="sig__scrawl ink" viewBox="0 0 168 52" role="img" aria-label={name ? `Signature of ${name}` : "Signature"}>
          <path d="M6 36c6-15 13-28 18-27 5 1-4 24 0 26 5 2 9-17 15-18 4-1 0 15 5 16 5 1 8-13 13-14 4-1 2 11 6 12 6 1 11-10 18-12 8-2 14 6 25 4 13-2 24-10 44-9" />
          <path d="M22 46c32-5 74-6 126-3" />
        </svg>
      ) : name}
    </span>
  );
}
