import { DESK_Y, LAPTOP, type V3 } from "./set";

/* How the backdrop pictures behind the flat scenes are taken (app/studio/room/Shot.tsx draws them from the 3D room, scripts/room-pictures.mjs saves them),
   and where a point of the room lands in DeskScene, so that what is drawn over a picture sits on the thing it belongs to. */

/** What a desk picture shows: the room with nobody in it, or only the laptop, hers or turned to you. */
export type Layer = "room" | "theirs" | "yours";
export interface Camera { from: V3; at: V3; up: V3; /** degrees, for a frame `full` units high about the line of sight */ fov: number; full: number; /** units of that frame left off at the top */ top: number }

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
const degrees = (half: number, far: number) => (2 * Math.atan(half / far) * 180) / Math.PI;

/** DeskScene: its viewBox, how many of its units a metre is where the interviewer sits, and where the middle of the people's `desk` picture lies in it. */
export const DESK_VIEW = { w: 1100, h: 520, perMetre: 388, cx: 550, cy: 245.35 };
/* The people's `desk` view (app/studio/people/views.ts) looks from [0, 2.35, 9.2] at [0, 0.795, 0.2], measured from the seat, and their pictures are cut off
   where the desk's far edge is: 0.3 in front of the seat and 0.475 above it. So the seat is put where that is true of this desk. */
const SEAT: V3 = [0, DESK_Y - 0.475, -0.6 - 0.3];
/** Her chair's place in the picture: drawn up to the desk. */
export const HER_CHAIR_AT = SEAT[2];
const FROM: V3 = [SEAT[0], SEAT[1] + 2.35, SEAT[2] + 9.2], AT: V3 = [SEAT[0], SEAT[1] + 0.795, SEAT[2] + 0.2];
const AHEAD = unit(sub(AT, FROM)), RIGHT = unit(cross(AHEAD, [0, 1, 0])), UP = cross(RIGHT, AHEAD), FAR = Math.hypot(...sub(AT, FROM));
const HALF = Math.max(DESK_VIEW.cy, DESK_VIEW.h - DESK_VIEW.cy);
export const DESK_CAMERA: Camera = { from: FROM, at: AT, up: [0, 1, 0], fov: degrees(HALF / DESK_VIEW.perMetre, FAR), full: HALF * 2, top: HALF - DESK_VIEW.cy };

/** A point of the room, in DeskScene's units. */
export function onDesk(p: V3): [number, number] {
  const d = sub(p, FROM), k = (DESK_VIEW.perMetre * FAR) / dot(d, AHEAD);
  return [DESK_VIEW.cx + dot(d, RIGHT) * k, DESK_VIEW.cy - dot(d, UP) * k];
}
/** The part of DeskScene the laptop's picture covers, [x, y, w, h], with room to spare for its open lid. */
export function laptopBox(layer: Layer): [number, number, number, number] {
  const z = LAPTOP.z0 + (layer === "yours" ? LAPTOP.slide : 0), reach = LAPTOP.d / 2 + 0.14;
  const all = [-1, 1].flatMap((x) => [-0.01, 0.46].flatMap((y) => [-1, 1].map((s) => onDesk([LAPTOP.x + x * (LAPTOP.w / 2 + 0.03), DESK_Y + y, z + s * reach]))));
  const x0 = Math.floor(Math.min(...all.map((p) => p[0]))), y0 = Math.floor(Math.min(...all.map((p) => p[1]))), x1 = Math.ceil(Math.max(...all.map((p) => p[0]))), y1 = Math.min(DESK_VIEW.h, Math.ceil(Math.max(...all.map((p) => p[1]))));
  return [x0, y0, x1 - x0, y1 - y0];
}

/** TableScene: the part of it the picture covers, its units to the metre, and where the middle of the table is. The people's `top` view looks straight down from 30 m. */
export const TABLE_VIEW = { x: 62, y: 8, w: 516, h: 536, perMetre: 127, cx: 320, cy: 262 };
const OFF = (TABLE_VIEW.y + TABLE_VIEW.h / 2 - TABLE_VIEW.cy) / TABLE_VIEW.perMetre, CHEST = 0.88; // the height at which a metre is 127 units
export const TABLE_CAMERA: Camera = { from: [0, CHEST + 29.6, OFF], at: [0, CHEST, OFF], up: [0, 0, -1], fov: degrees(TABLE_VIEW.h / TABLE_VIEW.perMetre / 2, 29.6), full: TABLE_VIEW.h, top: 0 };
