import { MODEL, REACH, see } from "./Poster";
import { LAPTOP, SCREEN_AT, SCREEN_FACES, type V3 } from "./set";
import { mix, type Frame } from "./timeline";

/* How the scene is framed on a screen of any shape: where the camera stands, and which part of what it sees is on the screen.
   Used by the live scene (Stage.tsx) and by the phones' film (filmPlane.ts), so the two agree to the pixel. No three.js here: phones load this. */

const PUSHED = Math.tan((15 * Math.PI) / 180);
/** Between two sizes, so that a zoom feels even all the way. */
const grow = (a: number, b: number, t: number) => a * (b / a) ** t;
const between = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

export interface Box { x: number; y: number; w: number; h: number }
/** Where the laptop's screen must land: its centre and its width, in px inside the view. */
export interface Landing { cx: number; cy: number; w: number }
/** The view the scene is shown in, in px: its size, the box the model opens in (the poster's), and where the laptop's screen lands (null: it covers the view). */
export interface Screen { width: number; height: number; box: Box; land: Landing | null; phone?: boolean; still?: boolean }
/** k is the size of the picture (px for a tangent of 1), and (cx, cy) is where the point the camera looks at lands. */
export interface Aim { pos: V3; look: V3; k: number; cx: number; cy: number }

export function aim(f: Frame, { width, height, box, land, phone, still }: Screen): Aim {
  const far = Math.max(40, Math.min(box.w / MODEL.w, box.h / MODEL.h)); // a phone on its side leaves the poster no height at all
  const [fx, fy] = see(f.focus);
  const near = phone ? f.near.phone : f.near.wide;
  let k = grow(far, phone ? (width / 3.7) * REACH : far * 1.5, near);
  let cx = mix(box.x + box.w / 2 + far * (fx - MODEL.x - MODEL.w / 2), width * (phone || still ? 0.5 : 0.42), near) - k * fx;
  let cy = mix(box.y + box.h / 2 + far * (fy - MODEL.y - MODEL.h / 2), height * (phone ? 0.56 : 0.6), near) - k * fy;

  // your seat: the back wall fills the picture, unless the stage is so narrow that the desk would be cut
  const seat = height / 2 / Math.max(Math.min(0.295, (0.47 * height) / width), (0.31 * height) / width);
  k = grow(k, seat, f.down);
  cx = mix(cx, width / 2, f.down);
  cy = mix(cy, height / 2, f.down);
  if (f.push <= 0) return { pos: f.pos, look: f.look, k, cx, cy };

  // into the laptop: end square on to the screen, at the distance where it is exactly as wide as the DOM mock
  const to = land ?? { cx: width / 2, cy: height / 2, w: Math.max(width, height * (LAPTOP.screenW / LAPTOP.screenH)) };
  const away = (LAPTOP.screenW * height) / (2 * PUSHED * to.w);
  const end: V3 = [SCREEN_AT[0] + SCREEN_FACES[0] * away, SCREEN_AT[1] + SCREEN_FACES[1] * away, SCREEN_AT[2] + SCREEN_FACES[2] * away];
  return { pos: between(f.pos, end, f.push), look: between(f.look, SCREEN_AT, f.push), k: grow(k, height / 2 / PUSHED, f.push), cx: mix(cx, to.cx, f.push), cy: mix(cy, to.cy, f.push) };
}
