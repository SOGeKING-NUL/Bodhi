import { MODEL, REACH, see } from "./eye";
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
  let k = grow(far, phone ? Math.min(Math.max(width / 2.5, height / 5.4), height / 3.2) * REACH : far * 1.5, near);
  let cx = mix(box.x + box.w / 2 + far * (fx - MODEL.x - MODEL.w / 2), width * (still || (phone && height >= width) ? 0.5 : phone ? 0.64 : 0.42), near) - k * fx;
  let cy = mix(box.y + box.h / 2 + far * (fy - MODEL.y - MODEL.h / 2), height * (phone ? 0.38 : 0.6), near) - k * fy;

  if (phone) { // (0.315, 0.133 and 0.09: the wall's top, the desk's edge and the top of her head, as tangents above and below the middle; 0.045: between her and the laptop)
    // your seat, on a screen that is taller than it is wide: near enough for her and the laptop to fill it, the wall up to the top, and the front of the desk left for the words
    const seat = Math.max(Math.min(1.25 * height, width / 0.405), width / 0.62), wall = 0.315 * seat;
    k = grow(k, seat, f.down);
    cx = mix(cx, width * (width > height ? 0.62 : 0.5) + 0.045 * seat, f.down);
    cy = mix(cy, Math.min(wall, Math.max(0.56 * height - 0.133 * seat, 64 + 0.09 * seat)), f.down);
  } else {
    // your seat: the back wall fills the picture, unless the stage is so narrow that the desk would be cut
    const seat = height / 2 / Math.max(Math.min(0.295, (0.47 * height) / width), (0.31 * height) / width);
    k = grow(k, seat, f.down);
    cx = mix(cx, width / 2, f.down);
    cy = mix(cy, height / 2, f.down);
  }
  if (f.push <= 0) return { pos: f.pos, look: f.look, k, cx, cy };

  // into the laptop: end square on to the screen, at the distance where it is exactly as wide as the DOM mock
  const to = land ?? { cx: width / 2, cy: height / 2, w: Math.max(width, height * (LAPTOP.screenW / LAPTOP.screenH)) };
  const away = phone ? 1.9 : (LAPTOP.screenW * height) / (2 * PUSHED * to.w); // on phones the same place for every shape, because the film was shot from one
  const end: V3 = [SCREEN_AT[0] + SCREEN_FACES[0] * away, SCREEN_AT[1] + SCREEN_FACES[1] * away, SCREEN_AT[2] + SCREEN_FACES[2] * away];
  return { pos: between(f.pos, end, f.push), look: between(f.look, SCREEN_AT, f.push), k: grow(k, (away * to.w) / LAPTOP.screenW, f.push), cx: mix(cx, to.cx, f.push), cy: mix(cy, to.cy, f.push) };
}
