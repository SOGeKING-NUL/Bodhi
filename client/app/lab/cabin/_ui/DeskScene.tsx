import { useId } from "react";
import "./people.css";
import { SET } from "./paint";
import { PEOPLE, picture, type InterviewerId, type PegState } from "./people";

/* City lights in the window: x, y, warm or cool. */
const LIGHTS: [number, number, 0 | 1][] = [
  [124, 196, 0], [136, 214, 1], [124, 232, 0], [160, 176, 0], [172, 208, 0], [160, 228, 1], [196, 222, 0],
  [236, 188, 1], [248, 206, 0], [236, 230, 0], [272, 164, 0], [284, 198, 1], [272, 220, 0], [304, 232, 0],
];
const VIEW = { wide: "0 0 1100 520", close: "336 64 612 456" };
/* Whoever sits across from you is a picture of their figurine (the `desk` view in people/views.ts): one metre wide at
   388 to the metre, placed so that the line where their desk cuts them off lies on the far edge of this one (y = 374).
   Their forearms come over that edge, so the picture is drawn after the desk. */
const SITTER = { x: 356, y: 78.3, width: 388, height: 334.1 };
const HEADS = ["calm", "speak", "listen", "think"] as const;

export interface DeskSceneProps {
  who: InterviewerId;
  state?: PegState;
  /** False while they are still on their way in: the chair is empty. */
  present?: boolean;
  /** "yours" once the laptop has been turned round for the coding round. */
  laptop?: "theirs" | "yours";
  /** "close" keeps the figure, the plate and the lamp, and drops the laptop: for narrow columns and phones. */
  crop?: keyof typeof VIEW;
  className?: string;
}

/** Your view across the desk. */
export function DeskScene({ who, state = "idle", present = true, laptop = "theirs", crop = "wide", className }: DeskSceneProps) {
  const pool = useId();
  const name = PEOPLE[who].name.toUpperCase();
  const plateW = name.length * 11.4 + 40;
  const speaking = present && state === "speaking";
  const doing = { idle: "", speaking: ", speaking", listening: ", listening", thinking: ", thinking" }[state];
  return (
    <svg className={`c-scene ${className ?? ""}`} viewBox={VIEW[crop]} role="img" aria-label={present ? `${PEOPLE[who].name} across the desk${doing}` : "An empty chair across the desk"}>
      <defs>
        <radialGradient id={pool}>
          <stop offset="0" stopColor={SET.lampHot} stopOpacity=".74" />
          <stop offset=".55" stopColor={SET.lamp} stopOpacity=".24" />
          <stop offset="1" stopColor={SET.lamp} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* wall */}
      <rect width="1100" height="520" fill={SET.wall} />
      <rect y="318" width="1100" height="202" fill={SET.wallLow} />
      <rect y="316" width="1100" height="3" fill={SET.rail} />

      {/* window: the sky in three bands, and the city */}
      <rect x="96" y="60" width="236" height="214" rx="5" fill={SET.frame} />
      <rect x="106" y="70" width="216" height="92" fill={SET.skyHigh} />
      <rect x="106" y="162" width="216" height="90" fill={SET.skyLow} />
      <rect x="106" y="252" width="216" height="12" fill={SET.skyEdge} />
      <path d="M106 264 V190 H146 V264 M152 264 V168 H188 V264 M192 264 V214 H222 V264 M228 264 V180 H258 V264 M264 264 V156 H296 V264 M298 264 V224 H322 V264" fill={SET.skyline} />
      {LIGHTS.map(([x, y, cool]) => <rect key={`${x}-${y}`} x={x} y={y} width="7" height="5" fill={cool ? SET.lightCool : SET.lightWarm} />)}
      <rect x="211" y="70" width="6" height="194" fill={SET.frame} />
      <rect x="86" y="272" width="256" height="11" rx="2" fill={SET.rail} />

      {/* clock, at nine */}
      <circle cx="900" cy="120" r="40" fill={SET.rail} />
      <circle cx="900" cy="120" r="33" fill={SET.wallLow} />
      <path d="M900 120 V96 M900 120 H882" stroke={SET.plate} strokeWidth="4" strokeLinecap="round" />

      {/* their chair */}
      <rect x="438" y="222" width="224" height="240" rx="34" fill={SET.chair} />
      <path d="M590 222 H628 Q662 222 662 256 V462 H590 Z" fill={SET.chairShade} />

      {/* desk */}
      <path d="M118 374 H982 L1140 502 H-40 Z" fill={SET.desk} />
      <rect x="118" y="374" width="864" height="4" fill={SET.deskLip} />
      <rect x="-40" y="500" width="1180" height="20" fill={SET.deskLeg} />
      <ellipse className="c-scene-pool" data-on={speaking ? "" : undefined} cx="742" cy="440" rx="330" ry="66" fill={`url(#${pool})`} />
      {present && (
        <g className="c-fig c-fig-desk" data-state={state}>
          <image href={picture(who, "desk-body")} {...SITTER} />
          {HEADS.map((h) => <image key={h} className="c-fig-head" data-is={h} href={picture(who, `desk-${h}`)} {...SITTER} />)}
        </g>
      )}

      {/* your resume, and a glass of chai */}
      <path d="M330 462 L474 456 L492 502 H322 Z" fill={SET.paper} />
      <path d="M346 474 H420 M344 484 H458 M343 494 H446" stroke={SET.paperLine} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M676 440 H706 L702 480 Q691 484 680 480 Z" fill={SET.chai} />
      <path d="M676 440 H706 L705 449 H677 Z" fill={SET.paper} opacity=".55" />

      {/* In the close crop the laptop would be cut by the frame, and the real editor sits beside the scene anyway. */}
      {crop === "close" ? null : laptop === "theirs" ? (
        <g>
          <path d="M262 324 Q262 316 270 316 H402 Q410 316 410 324 L418 420 H254 Z" fill={SET.laptop} />
          <path d="M362 316 H402 Q410 316 410 324 L418 420 H366 Z" fill={SET.laptopShade} />
          <circle cx="330" cy="368" r="8" fill={SET.laptopShade} />
          <rect x="246" y="418" width="180" height="7" rx="3.5" fill={SET.laptopBase} />
        </g>
      ) : (
        <g transform="translate(-44 0)">
          <path d="M250 300 Q250 292 258 292 H414 Q422 292 422 300 L426 420 H246 Z" fill={SET.laptop} />
          <path d="M260 304 H412 L415 410 H257 Z" fill={SET.screen} />
          <path d="M272 322 H330 M272 338 H372 M286 354 H352 M286 370 H392 M286 386 H336" stroke={SET.codeLine} strokeWidth="5" strokeLinecap="round" />
          <path d="M338 322 H366 M360 354 H384" stroke={SET.lamp} strokeWidth="5" strokeLinecap="round" />
          <path d="M246 420 H426 L448 462 H224 Z" fill={SET.laptop} />
          <path d="M256 428 H416 L428 452 H244 Z" fill={SET.laptopShade} />
          <rect x="224" y="460" width="224" height="7" rx="3.5" fill={SET.laptopBase} />
        </g>
      )}

      {/* nameplate */}
      <g transform={`translate(${550 - plateW / 2} 402)`}>
        <rect y="4" width={plateW} height="40" rx="3" fill={SET.plateBase} />
        <rect width={plateW} height="38" rx="3" fill={SET.plate} />
        <rect width={plateW} height="2.5" fill={SET.lamp} />
        <text className="c-scene-name" data-lit={speaking ? "" : undefined} x={plateW / 2} y="26.5" textAnchor="middle">{name}</text>
      </g>

      {/* lamp */}
      <ellipse cx="872" cy="436" rx="46" ry="11" fill={SET.rail} />
      <rect x="867" y="296" width="10" height="138" fill={SET.metal} />
      <path d="M822 300 L840 238 Q872 228 904 238 L922 300 Z" fill={SET.shade} />
      <path d="M884 232 Q896 234 904 238 L922 300 H890 Z" fill={SET.shadeDark} />
      <ellipse cx="872" cy="300" rx="50" ry="6" fill={SET.lamp} />
    </svg>
  );
}
