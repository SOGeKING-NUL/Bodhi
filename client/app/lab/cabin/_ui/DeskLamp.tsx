import { useId, type CSSProperties } from "react";
import { SET } from "./paint";

/** The lamp from the desk. Its pool of light grows with `level` (0 to 1): the microphone check. */
export function DeskLamp({ level = 0, on = true, width = 200 }: { level?: number; on?: boolean; width?: number }) {
  const pool = useId();
  const l = on ? Math.min(1, Math.max(0, level)) : 0;
  return (
    <svg className="c-lamp" width={width} height={width * 0.68} viewBox="0 0 220 150" aria-hidden data-on={on ? "" : undefined} style={{ "--level": l } as CSSProperties}>
      <defs>
        <radialGradient id={pool}>
          <stop offset="0" stopColor={SET.lamp} stopOpacity=".6" />
          <stop offset=".6" stopColor={SET.lamp} stopOpacity=".2" />
          <stop offset="1" stopColor={SET.lamp} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse className="c-lamp-pool" cx="110" cy="128" rx="108" ry="21" fill={`url(#${pool})`} />
      <ellipse cx="110" cy="127" rx="30" ry="7" fill={SET.metalDark} />
      <rect x="106.5" y="58" width="7" height="68" fill={SET.metal} />
      <path d="M77 60 L89 19 Q110 12 131 19 L143 60 Z" fill={SET.shade} />
      <path d="M118 15 Q126 16.5 131 19 L143 60 H122 Z" fill={SET.shadeDark} />
      <ellipse className="c-lamp-bulb" cx="110" cy="60" rx="33" ry="4.2" />
    </svg>
  );
}
