import Link from "next/link";
import { SET } from "./paint";

/** "Bodhi" with the lamp and its light. */
export function Wordmark({ href = "/lab/cabin" }: { href?: string }) {
  return (
    <Link href={href} className="c-wordmark" aria-label="Bodhi">
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden>
        <path d="M3.4 11.6 L7 2.6 Q10 1.6 13 2.6 L16.6 11.6 Z" fill="var(--act)" />
        <ellipse cx="10" cy="16.4" rx="8" ry="1.9" fill={SET.lamp} />
      </svg>
      Bodhi
    </Link>
  );
}
