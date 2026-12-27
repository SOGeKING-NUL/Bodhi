"use client";

import "./switch.css";
import { setTheme, TIMES, useTheme, type Theme } from "./useTheme";

let wiping: ReturnType<typeof setTimeout>;
/** Marks the page while the new time of day opens over it (switch.css says why). */
function wipeTo(theme: Theme, from: Element) {
  const page = document.documentElement;
  clearTimeout(wiping);
  page.dataset.wipe = "";
  setTheme(theme, from);
  wiping = setTimeout(() => delete page.dataset.wipe, 600);
}

/** Day, dusk or night. One drawing: the sun sinks behind the horizon, then a bite turns its disc into a moon. */
export function ThemeSwitch({ className = "" }: { className?: string }) {
  const now = useTheme();
  const at = TIMES.findIndex((t) => t.id === now);
  const next = TIMES[(at + 1) % TIMES.length];
  return (
    <button type="button" aria-label={`Time of day: ${TIMES[at].label}. Change to ${next.label}.`} title={`${TIMES[at].label}. Click for ${next.label}.`} className={`b-theme ${className}`}
      onClick={(e) => wipeTo(next.id, e.currentTarget)}>
      <svg viewBox="0 0 24 24" aria-hidden>
        <mask id="b-moon"><rect width="24" height="24" fill="white" /><circle className="b-theme-bite" cx="12" cy="12" r="6" fill="black" /></mask>
        <clipPath id="b-sky"><rect className="b-theme-sky" width="24" height="24" /></clipPath>
        <g clipPath="url(#b-sky)">
          <g className="b-theme-sun">
            <circle className="b-theme-disc" cx="12" cy="12" r="4.6" mask="url(#b-moon)" />
            <g className="b-theme-rays">{Array.from({ length: 8 }, (_, i) => <path key={i} d="M12 3.2v2.2" transform={`rotate(${i * 45} 12 12)`} />)}</g>
          </g>
        </g>
        <path className="b-theme-horizon" d="M3 16.5h18" />
      </svg>
    </button>
  );
}
