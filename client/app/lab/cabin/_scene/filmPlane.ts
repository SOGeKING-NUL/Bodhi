import { aim, type Screen } from "./aim";
import { SCREEN_AT, type V3 } from "./set";
import { frameAt } from "./timeline";

/* The phones' film of the opening scene: how its pictures were taken, and where they go on a screen of any shape.
   For most of the scroll the camera stands still, and only the zoom changes. So the film is a few plates (the whole room) with, for each frame,
   the small patches that differ from the plate; only where the camera travels is a frame a whole picture. All of them are measured on the
   film's own plane (a tangent of 1 is `scale` px), and lay() says where that plane is on the screen: the live scene's own framing (aim.ts).
   The film is shot by scripts/film/shoot.mjs through the page cabin/film. Change the timeline, the room or her, and it has to be shot again. */

/** The view the film was shot for. Its shape matters only during the push into the laptop, where the camera's path depends on it a little. */
export const FILMED: Screen = { width: 390, height: 430, box: { x: -179, y: 64, w: 601, h: 358 }, land: { cx: 195, cy: 184, w: 358 }, phone: true };
export const filmed = (p: number) => aim(frameAt(p), FILMED);

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V3): V3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
/** A point of the room as a camera sees it: x to the right and y down, as tangents, and how far away it is. */
export function sight({ pos, look }: { pos: V3; look: V3 }, p: V3): V3 {
  const a = unit(sub(look, pos)), r = unit([-a[2], 0, a[0]]), u: V3 = [r[1] * a[2] - r[2] * a[1], r[2] * a[0] - r[0] * a[2], r[0] * a[1] - r[1] * a[0]], d = sub(p, pos), z = dot(d, a);
  return [dot(d, r) / z, -dot(d, u) / z, z];
}

/** Where the film's plane is on the screen at `p` while the picture taken at `at` is shown: a point (x, y) of the plane is at (left + k x, top + k y) px.
    Between two frames the picture still zooms and moves with the scroll: it is held by what the camera looks at, or by the laptop's screen once it flies there. */
export function lay(p: number, at: number, screen: Screen) {
  const now = aim(frameAt(p), screen), then = filmed(at), f = frameAt(at), held = f.push > 0 ? SCREEN_AT : f.look;
  const [x, y, z] = sight(now, held), [u, v, far] = sight(then, held), k = (now.k / z) * far;
  return { k, left: now.cx + now.k * x - k * u, top: now.cy + now.k * y - k * v };
}
