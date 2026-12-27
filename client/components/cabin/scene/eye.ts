import { DOOR, FRONT, ROOM, WALL_H, type V3 } from "./set";
import { frameAt } from "./timeline";

/* The opening camera (shot A at p = 0) and the vectors it takes, apart from the drawing (Poster.tsx), because the phones' film works them out in a worker (filmPlayer.ts). */

/** The camera as the scene opens. */
export const START = frameAt(0), { pos: EYE, look: LOOK } = START;
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V3): V3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
export const AHEAD = unit(sub(LOOK, EYE));
const RIGHT = unit(cross(AHEAD, [0, 1, 0])), UP = cross(RIGHT, AHEAD);

/** How far away the model is: one metre of it is 1 / REACH wide, as a tangent. */
export const REACH = Math.hypot(...sub(LOOK, EYE));
/** A point in the room to a point in the picture, x right and y down, as tangents from the middle. */
export function see(p: V3): [number, number] {
  const d = sub(p, EYE), z = dot(d, AHEAD);
  return [dot(d, RIGHT) / z, -dot(d, UP) / z];
}
/** The part of the picture that has to be in view: from the left wall's near end to the door, and from the back corner to the floor's front one.
    The wall beyond the door may run off the page. The poster is this box; Stage.tsx opens on the same one. */
const LEFT = see([-ROOM - 0.25, WALL_H, FRONT])[0], TOP = see([-ROOM - 0.25, WALL_H, -ROOM - 0.25])[1];
export const MODEL = { x: LEFT, y: TOP, w: see([DOOR.x1 + 0.12, 0, -ROOM])[0] - LEFT, h: see([ROOM, -0.25, FRONT])[1] - TOP };
