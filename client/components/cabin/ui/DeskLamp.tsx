import { useId, type CSSProperties } from "react";
import { SET } from "./paint";

const SHADE = "M77 60 L89 19 Q110 12 131 19 L143 60 Z";

/** The lamp from the desk. `on` lights it: the shade, the bulb, the air under it and a pool on the desk. `level` (0 to 1) makes the light stronger and wider: the microphone check. */
export function DeskLamp({ level = 0, on = true, width = 200 }: { level?: number; on?: boolean; width?: number }) {
  const id = useId(), glow = `${id}glow`, cone = `${id}cone`, lit = `${id}lit`;
  const l = on ? Math.min(1, Math.max(0, level)) : 0;
  return (
    <svg className="c-lamp" width={width} height={width * 0.68} viewBox="0 0 220 150" aria-hidden data-on={on ? "" : undefined} style={{ "--level": l } as CSSProperties}>
      <defs>
        <radialGradient id={glow}>
          <stop offset="0" stopColor={SET.lamp} stopOpacity=".6" />
          <stop offset=".6" stopColor={SET.lamp} stopOpacity=".2" />
          <stop offset="1" stopColor={SET.lamp} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={cone} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(110 58) scale(70 92)">
          <stop offset="0" stopColor={SET.lamp} stopOpacity=".8" />
          <stop offset="1" stopColor={SET.lamp} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={lit} x2="0" y2="1">
          <stop offset="0" stopColor={SET.lamp} stopOpacity=".75" />
          <stop offset="1" stopColor={SET.lampHot} />
        </linearGradient>
      </defs>
      <g className="c-lamp-light">
        <circle className="c-lamp-beam" cx="110" cy="62" r="92" fill={`url(#${glow})`} />
        <ellipse className="c-lamp-pool" cx="110" cy="128" rx="108" ry="21" fill={`url(#${glow})`} />
      </g>
      <ellipse cx="110" cy="127" rx="30" ry="7" fill={SET.metalDark} />
      <rect x="106.5" y="58" width="7" height="68" fill={SET.metal} />
      <path d={SHADE} fill={SET.shade} />
      <path d="M118 16 Q126 17 131 19 L143 60 H122 Z" fill={SET.shadeDark} />
      <ellipse className="c-lamp-rim" cx="110" cy="60" rx="33" ry="4.2" />
      <g className="c-lamp-light">
        <path className="c-lamp-beam" d="M77 60 H143 L178 127 Q110 146 42 127 Z" fill={`url(#${cone})`} />
        <ellipse cx="110" cy="60" rx="33" ry="4.2" fill={SET.lamp} />
        <circle cx="110" cy="62" r="9" fill={SET.lampHot} />
        <path d={SHADE} fill={`url(#${lit})`} />
      </g>
    </svg>
  );
}
