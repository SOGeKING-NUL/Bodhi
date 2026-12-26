import { useId } from "react";
import "./people.css";
import { SET } from "./paint";
import { PEOPLE, picture, type InterviewerId, type PegState } from "./people";
import { DESK_Y, PLATE_AT, POOL_AT } from "../_scene/set";
import { DESK_VIEW, laptopBox, onDesk } from "../_scene/views";

/* The room is a picture of the 3D cabin, taken from your chair with nobody in it (scripts/room-pictures.mjs; one for each time of day,
   picked in people.css). What is drawn over it is placed by the room's own measurements: the name on the plate, the lamp's light on the desk, the laptop. */
/** Rounded, because the server and the browser may disagree about the last digit, and React then reports a mismatch. */
const round = (n: number) => +n.toFixed(1);
const [PLATE_X, PLATE_Y] = onDesk([PLATE_AT[0], DESK_Y + 0.076, PLATE_AT[2] - 0.016]).map(round);
const [POOL_X, POOL_Y] = onDesk(POOL_AT).map(round), POOL_R = round(onDesk([POOL_AT[0] + 0.5, POOL_AT[1], POOL_AT[2]])[0] - POOL_X);
const LAPTOP = { theirs: laptopBox("theirs"), yours: laptopBox("yours") };

const VIEW = { wide: "0 0 1100 520", close: "336 64 612 456" };
/* Whoever sits across from you is a picture of their figurine (the `desk` view in people/views.ts): one metre wide at
   388 to the metre, placed so that the line where their desk cuts them off lies on the far edge of this one (y = 374).
   Their forearms come over that edge, so the picture is drawn over the room's. */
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
  const speaking = present && state === "speaking";
  const doing = { idle: "", speaking: ", speaking", listening: ", listening", thinking: ", thinking" }[state];
  const [x, y, width, height] = LAPTOP[laptop];
  return (
    <svg className={`c-scene ${className ?? ""}`} viewBox={VIEW[crop]} role="img" aria-label={present ? `${PEOPLE[who].name} across the desk${doing}` : "An empty chair across the desk"}>
      <defs>
        <radialGradient id={pool}>
          <stop offset="0" stopColor={SET.lampHot} stopOpacity=".74" />
          <stop offset=".55" stopColor={SET.lamp} stopOpacity=".24" />
          <stop offset="1" stopColor={SET.lamp} stopOpacity="0" />
        </radialGradient>
      </defs>

      <foreignObject width={DESK_VIEW.w} height={DESK_VIEW.h}><div className="c-room c-room-desk" /></foreignObject>
      <ellipse className="c-scene-pool" data-on={speaking ? "" : undefined} cx={POOL_X} cy={POOL_Y} rx={POOL_R} ry={round(POOL_R * 0.19)} fill={`url(#${pool})`} />
      {present && (
        <g className="c-fig c-fig-desk" data-state={state}>
          <image href={picture(who, "desk-body")} {...SITTER} />
          {HEADS.map((h) => <image key={h} className="c-fig-head" data-is={h} href={picture(who, `desk-${h}`)} {...SITTER} />)}
        </g>
      )}

      {/* The laptop is its own picture, laid over them: theirs stands between you and their arm. In the close crop it would be cut by the frame, and the real editor sits beside the scene anyway. */}
      {crop === "wide" && <foreignObject key={laptop} x={x} y={y} width={width} height={height}><div className={`c-room c-room-${laptop}`} /></foreignObject>}

      <text className="c-scene-name" data-lit={speaking ? "" : undefined} x={PLATE_X} y={PLATE_Y + 5} textAnchor="middle">{name}</text>
    </svg>
  );
}
