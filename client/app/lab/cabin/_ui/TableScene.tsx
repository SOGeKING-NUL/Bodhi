import { useId } from "react";
import "./people.css";
import { SET } from "./paint";
import { PEOPLE, picture, type PegId } from "./people";
import { TABLE_VIEW } from "../_scene/views";

const CX = 320, CY = 262, R = 190;
/* Clockwise from your chair at the bottom: a peer, the moderator, two more peers. */
const ANGLES = [90, 162, 234, 306, 18];
/** Rounded, because the server and the browser may disagree about the last digit of a cosine, and React then reports a mismatch. */
const polar = (deg: number, r: number) => { const a = (deg * Math.PI) / 180; return { x: +(CX + r * Math.cos(a)).toFixed(2), y: +(CY + r * Math.sin(a)).toFixed(2) }; };
const seat = (deg: number) => ({ ...polar(deg, R), deg });
/* Each person is a picture of their seated figurine from straight above, facing down the picture (the `top` view in
   people/views.ts): 0.96 m square at 127 to the metre, hung so that the middle of the body is on the chair. */
const SITTER = { x: -61, y: -42, width: 122, height: 122 };

export type TableSpeaker = PegId | "you" | null;
export interface TableSceneProps {
  /** The three other candidates, in seat order. */
  peers: readonly [PegId, PegId, PegId];
  /** Who has the floor: a peer, "moderator", "you", or nobody. */
  speaking?: TableSpeaker;
  /** Light your chair without anyone speaking, as on the setup screen. */
  youLit?: boolean;
  /** Who has sat down. Everyone, unless given. */
  present?: readonly PegId[];
  /** Hide the name plates when the scene is small. */
  labels?: boolean;
  className?: string;
}

/** The round table from above: the moderator, three peers and your chair. */
export function TableScene({ peers, speaking = null, youLit, present, labels = true, className }: TableSceneProps) {
  const pool = useId();
  const [you, ...others] = ANGLES.map(seat);
  const who: PegId[] = [peers[0], "moderator", peers[1], peers[2]];
  const lit = speaking === "you" || youLit;
  const at = speaking === "you" ? you : others[who.indexOf(speaking as PegId)];
  const said = speaking === "you" ? "You are speaking." : speaking ? `${PEOPLE[speaking].name} is speaking.` : "";
  return (
    <svg className={`c-scene ${className ?? ""}`} viewBox={labels ? "62 8 516 536" : "62 42 516 462"} role="img" aria-label={`A round table with the moderator, ${peers.map((p) => PEOPLE[p].name).join(", ")} and your chair. ${said}`}>
      <defs>
        <radialGradient id={pool}>
          <stop offset="0" stopColor={SET.lamp} stopOpacity=".3" />
          <stop offset=".6" stopColor={SET.lamp} stopOpacity=".1" />
          <stop offset="1" stopColor={SET.lamp} stopOpacity="0" />
        </radialGradient>
      </defs>
      {(at ?? (youLit && you)) && <circle className="c-scene-spot" cx={(at || you).x} cy={(at || you).y} r="92" fill={`url(#${pool})`} />}

      {/* The table, its five chairs and what is on it: a picture of the 3D set from straight above, on a clear ground, so the page's floor is its floor
          (scripts/room-pictures.mjs; one for each time of day, picked in people.css). */}
      <foreignObject x={TABLE_VIEW.x} y={TABLE_VIEW.y} width={TABLE_VIEW.w} height={TABLE_VIEW.h}><div className="c-room c-room-table" /></foreignObject>

      {/* your chair, outlined in lamp */}
      <g transform={`translate(${you.x} ${you.y})`} fill={SET.lamp} fillOpacity={lit ? 0.22 : 0} stroke="var(--lamp-mark)" strokeWidth="2.5">
        <circle r="32" />
        <path d="M-38 16 A41 41 0 0 0 38 16" fill="none" strokeWidth="7" strokeLinecap="round" opacity={lit ? 1 : 0.7} />
      </g>

      {others.map((s, i) => {
        const id = who[i], on = speaking === id;
        return (
          <g key={id} transform={`translate(${s.x} ${s.y})`}>
            {(!present || present.includes(id)) && (
              <g className="c-peg-art" data-state={on ? "speaking" : "idle"}>
                {/* turned to face the middle of the table */}
                <g className="c-peg-bob c-fig"><image href={picture(id, "top")} {...SITTER} transform={`rotate(${s.deg + 90})`} /></g>
              </g>
            )}
          </g>
        );
      })}

      {labels && [you, ...others].map((s, i) => {
        const text = (i === 0 ? "You" : PEOPLE[who[i - 1]].first).toUpperCase(), w = text.length * 10.2 + 24, up = s.deg > 180;
        const on = i === 0 ? lit : speaking === who[i - 1];
        return (
          <g key={s.deg} transform={`translate(${s.x - w / 2} ${up ? s.y - 86 : s.y + 56})`}>
            <rect width={w} height="29" rx="4" fill="var(--panel)" />
            <rect width={w} height="1.5" fill={SET.lamp} opacity={on ? 1 : 0.55} />
            <text className="c-scene-name c-scene-name-sm" data-lit={on ? "" : undefined} x={w / 2} y="19.5" textAnchor="middle">{text}</text>
          </g>
        );
      })}
    </svg>
  );
}
