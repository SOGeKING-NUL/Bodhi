import type { CSSProperties } from "react";
import { PAINT, SET, type SetName } from "../_ui/paint";
import { BLIND, CHAIR_PARTS, CLOCK_AT, DESK_Y, DOOR, DOOR_PARTS, FRONT, GLASS, HER_CHAIR_Z, KEY_FROM, LAMP_AT, LAMP_TURN, LAPTOP, LAPTOP_BASE, LIGHT, POOL_AT, ROOM, ROOM_PARTS, STANDING, SUN, VISITOR_PARTS, WALL_H, WINDOW, place, turner, type Part, type Tone, type V3 } from "./set";
import { frameAt } from "./timeline";

/* Shot A at p = 0, drawn as SVG from the same parts and through the same camera as the 3D set,
   so the canvas can fade in over it without anything moving. Shown until the first frame, and wherever WebGL is missing.
   It leaves out what is too small to see at this size (`fine` in set.ts), which is most of the weight. */

const START = frameAt(0), { pos: EYE, look: LOOK } = START;
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
const AHEAD = unit(sub(LOOK, EYE)), RIGHT = unit(cross(AHEAD, [0, 1, 0])), UP = cross(RIGHT, AHEAD);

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
const spot = (p: V3) => see(p).map((n) => Math.round(n * 10000) / 10).join();

/* How much of its own colour a face shows before the lamp is on: Lambert's rule with the lights of Cabin.tsx, for each time of day.
   Written into the page as --f-top and the rest; scene.css mixes each polygon's colour with black by that much, in linear light. */
type Face = "top" | "z" | "x" | "shadow" | "flat";
const linear = (hex: string) => [1, 3, 5].reduce((sum, i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return sum + (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) / 3; }, 0);
const SUNWARD = unit(KEY_FROM);
const shades = (l: (typeof LIGHT)[keyof typeof LIGHT]) => {
  const at = (k: readonly number[]) => k[0] + (k[1] - k[0]) * l.lit, tint = linear(l.cool) + (linear(l.warm) - linear(l.cool)) * l.lit;
  const face = (n: V3, key = 1) => Math.min(100, (100 * (key * at(l.key) * tint * Math.max(0, dot(n, SUNWARD)) + at(l.sky) * (linear(l.under) + (linear(l.over) - linear(l.under)) * (0.5 + 0.5 * n[1])))) / Math.PI).toFixed(1);
  return `--f-top:${face([0, 1, 0])}%;--f-z:${face([0, 0, 1])}%;--f-x:${face([1, 0, 0])}%;--f-shadow:${face([0, 1, 0], 0)}%;--sun:${l.sun};--pool:${l.pool * l.lit}`;
};
const SHADES = `.cs-scene{${shades(LIGHT.light)}}[data-theme="dusk"] .cs-scene{${shades(LIGHT.dusk)}}[data-theme="dark"] .cs-scene{${shades(LIGHT.dark)}}`;
const tone = (name: Tone) => (name in PAINT ? PAINT[name as keyof typeof PAINT] : SET[name as SetName]);

function Poly({ points, fill, face = "flat", opacity }: { points: V3[]; fill: string; face?: Face; opacity?: number | string }) {
  return <polygon className={face[0]} points={points.map(spot).join(" ")} style={{ "--c": fill, opacity } as CSSProperties} />;
}
/** A part's faces. They share its colour, so it is written once. */
function Faces({ of }: { of: Solid }) {
  return <g style={{ "--c": of.faces[0]?.fill } as CSSProperties}>{of.faces.map((f, k) => <polygon key={k} className={f.face[0]} points={f.points.map(spot).join(" ")} />)}</g>;
}

/* A part as the camera sees it: the faces turned towards it, and the box it fills, for putting the parts in order. */
interface Solid { faces: { points: V3[]; face: Face; fill: string }[]; all: V3[]; lo: V3; hi: V3; box: [number, number, number, number]; far: number }
const CORNERS = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z): V3 => [x, y, z])));
function solid(p: Part): Solid {
  const h: V3 = [(p.max[0] - p.min[0]) / 2, (p.max[1] - p.min[1]) / 2, (p.max[2] - p.min[2]) / 2], mid: V3 = [(p.min[0] + p.max[0]) / 2, (p.min[1] + p.max[1]) / 2, (p.min[2] + p.max[2]) / 2];
  const spin = turner(p.turn ?? [0, 0, 0]), slim = p.shape ? 0.82 : 1; // a tube is drawn as a box a little narrower than itself
  const put = (v: V3): V3 => { const t = spin([v[0] * h[0] * slim, v[1] * h[1], v[2] * h[2] * slim]); return [t[0] + mid[0], t[1] + mid[1], t[2] + mid[2]]; };
  const all = CORNERS.map(put), fill = tone(p.color);
  let faces: Solid["faces"];
  if (p.shape && (p.taper ?? 1) < 0.3) faces = [{ points: [put([-1, -1, 0]), put([1, -1, 0]), put([0, 1, 0])], face: "z", fill }]; // a leaf
  else faces = [0, 1, 2].flatMap((a) => [-1, 1].map((s) => {
    const n = spin([a === 0 ? s : 0, a === 1 ? s : 0, a === 2 ? s : 0]), b = (a + 1) % 3, c = (a + 2) % 3;
    const points = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const v = [0, 0, 0]; v[a] = s; v[b] = i; v[c] = j; return put([v[0], v[1], v[2]]); });
    const face: Face = Math.abs(n[1]) > 0.7 ? "top" : n[2] > Math.abs(n[0]) ? "z" : "x";
    return { points, face, fill, seen: dot(n, sub(EYE, points[0])) > 0 };
  })).filter((f) => f.seen);
  const flat = all.map(see), span = (k: number, pick: (...n: number[]) => number) => pick(...all.map((v) => v[k]));
  return { faces, all, lo: [span(0, Math.min), span(1, Math.min), span(2, Math.min)], hi: [span(0, Math.max), span(1, Math.max), span(2, Math.max)], box: [Math.min(...flat.map((f) => f[0])), Math.min(...flat.map((f) => f[1])), Math.max(...flat.map((f) => f[0])), Math.max(...flat.map((f) => f[1]))], far: dot(sub(mid, EYE), AHEAD) };
}
/** Back to front. One part goes before another if it lies wholly behind, below or to the far side of it and they overlap in the picture. */
function inOrder(parts: Part[]) {
  const all = parts.map(solid).sort((a, b) => b.far - a.far);
  const behind = (a: Solid, b: Solid) => [0, 1, 2].some((k) => a.hi[k] <= b.lo[k] + 0.002);
  const first = (a: Solid, b: Solid) => a.box[0] < b.box[2] && b.box[0] < a.box[2] && a.box[1] < b.box[3] && b.box[1] < a.box[3] && behind(a, b) && !behind(b, a);
  const waits = all.map((b) => all.filter((a) => a !== b && first(a, b)).length), out: Solid[] = [], left = new Set(all.keys());
  while (left.size) {
    const next = [...left].find((i) => waits[i] === 0) ?? [...left][0];
    left.delete(next);
    out.push(all[next]);
    for (const i of left) if (first(all[next], all[i])) waits[i]--;
  }
  return out;
}

/** Where a part standing in the room keeps the key light off the floor: its corners, slid along the light as far as the walls, and the outline round them. */
function shadowOf(corners: V3[]): V3[] {
  const slide = [KEY_FROM[0] / KEY_FROM[1], KEY_FROM[2] / KEY_FROM[1]];
  const all = corners.map(([x, y, z]) => [Math.min(ROOM, x - y * slide[0]), Math.max(-ROOM, z - y * slide[1])] as const).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const half = (points: typeof all) => points.reduce<typeof all>((line, p) => {
    while (line.length > 1) {
      const [u, v] = line.slice(-2);
      if ((v[0] - u[0]) * (p[1] - u[1]) - (v[1] - u[1]) * (p[0] - u[0]) > 0) break;
      line.pop();
    }
    return [...line, p];
  }, []).slice(0, -1);
  return [...half(all), ...half([...all].reverse())].map(([x, z]) => [x, 0, z]);
}

const ring = (centre: V3, r: number, a: V3, b: V3): V3[] => Array.from({ length: 20 }, (_, i) => {
  const t = (i / 20) * Math.PI * 2, c = Math.cos(t) * r, s = Math.sin(t) * r;
  return [centre[0] + a[0] * c + b[0] * s, centre[1] + a[1] * c + b[1] * s, centre[2] + a[2] * c + b[2] * s];
});
/** A flat rectangle at the back of the window's depth: what is outside. */
const pane = (z0: number, z1: number, y0: number, y1: number): V3[] => [[-ROOM - 0.23, y0, z0], [-ROOM - 0.23, y0, z1], [-ROOM - 0.23, y1, z1], [-ROOM - 0.23, y1, z0]];
/** A point at the window, carried along the sun's rays to the floor. */
const fall = (y: number, z: number): V3 => [-ROOM - (SUN[0] / SUN[1]) * y, 0, z - (SUN[2] / SUN[1]) * y];

// the desk lamp's shade: two rims and the cloth between them
const turn = turner([0, LAMP_TURN, 0]);
const lean = turn([-0.5 * Math.sin(0.42), 0.03 + 0.5 * Math.cos(0.42), 0]);
const armTop: V3 = [LAMP_AT[0] + lean[0], LAMP_AT[1] + lean[1], LAMP_AT[2] + lean[2]];
const AXIS = turn([Math.sin(0.83), Math.cos(0.83), 0]), ACROSS = turn([-Math.cos(0.83), Math.sin(0.83), 0]), DEEP = turn([0, 0, 1]);
const onAxis = (k: number): V3 => [armTop[0] + AXIS[0] * k, armTop[1] + AXIS[1] * k, armTop[2] + AXIS[2] * k];
const wideRim = ring(onAxis(-0.145), 0.16, ACROSS, DEEP), narrowRim = ring(onAxis(0.045), 0.045, ACROSS, DEEP);

/* Everything that stands in the room as the scene opens: the laptop shut, the door closed, both chairs in. */
const drawn = (p: Part) => !p.fine || (p.shape === "tube" && (p.taper ?? 1) < 0.3);
const OPENING: Part[] = [
  ...STANDING,
  ...place(CHAIR_PARTS, [0, 0, HER_CHAIR_Z]),
  ...place(VISITOR_PARTS, [START.yourChair.x, 0, START.yourChair.z], START.yourChair.turn),
  ...place([...LAPTOP_BASE, { min: [-LAPTOP.w / 2, LAPTOP.base, -LAPTOP.d / 2], max: [LAPTOP.w / 2, LAPTOP.base + LAPTOP.lid, LAPTOP.d / 2], color: "laptop" }], [LAPTOP.x, DESK_Y, LAPTOP.z0]),
  ...place(DOOR_PARTS, [DOOR.x0, 0, DOOR.z + DOOR.thick / 2]),
].filter(drawn);
// what would be a few pixels across is left to the 3D set
const SOLIDS = inOrder(OPENING).filter((s) => s.faces.length === 1 || s.box[2] - s.box[0] > 0.0035 || s.box[3] - s.box[1] > 0.0035);
const SHELL = ROOM_PARTS.map(solid);
// only what is big enough to throw a shadow you would miss
const SHADOWS = SOLIDS.filter((s) => s.hi[1] > 0.3 && s.hi[0] - s.lo[0] > 0.1 && s.hi[2] - s.lo[2] > 0.1).map((s) => shadowOf(s.all));

export function Poster({ gone }: { gone?: boolean }) {
  const { z0, z1, y0, y1 } = WINDOW, zm = (z0 + z1) / 2, open = y1 - BLIND;
  return (
    <div className="cs-poster" data-gone={gone ? "" : undefined}>
      <style>{SHADES}</style>
      <svg viewBox={[MODEL.x, MODEL.y, MODEL.w, MODEL.h].map((n) => n * 1000).join(" ")} aria-hidden>
        <Poly fill={SET.skyHigh} points={pane(z0 - 0.6, z1 + 0.5, y0 - 0.4, y1 + 0.2)} />
        <Poly fill={SET.skyLow} points={pane(z0 - 0.6, z1 + 0.5, y0 - 0.4, y0 + 0.55)} />
        <Poly fill={SET.skyline} points={pane(z0 - 0.6, zm, y0 - 0.4, y0 + 0.2)} />
        <Poly fill={SET.skyline} points={pane(zm, z1 + 0.5, y0 - 0.4, y0 + 0.5)} />
        {SHELL.map((s, i) => <Faces key={i} of={s} />)}
        <g className="cs-poster-shade">{SHADOWS.map((points, i) => <Poly key={i} fill={SET.floor} face="shadow" points={points} />)}</g>
        {[[z0, zm - 0.05], [zm + 0.05, z1]].map(([a, b]) => <Poly key={a} fill={SET.sun} opacity="calc(var(--sun) * .7)" points={[fall(y0, a), fall(y0, b), fall(open, b), fall(open, a)]} />)}
        {SOLIDS.map((s, i) => <Faces key={i} of={s} />)}
        <Poly fill={SET.glass} face="top" opacity={0.34} points={[[GLASS.min[0], DESK_Y, GLASS.min[2]], [GLASS.max[0], DESK_Y, GLASS.min[2]], [GLASS.max[0], DESK_Y, GLASS.max[2]], [GLASS.min[0], DESK_Y, GLASS.max[2]]]} />

        <Poly fill={SET.lamp} opacity="calc(var(--pool) * .55)" points={ring(POOL_AT, 0.36, [1, 0, 0], [0, 0, 1])} />

        <Poly fill={PAINT.frames} face="z" points={ring([CLOCK_AT[0], CLOCK_AT[1], CLOCK_AT[2] + 0.045], 0.165, [1, 0, 0], [0, 1, 0])} />
        <Poly fill={SET.paper} face="z" points={ring([CLOCK_AT[0], CLOCK_AT[1], CLOCK_AT[2] + 0.045], 0.145, [1, 0, 0], [0, 1, 0])} />
        <Poly fill={SET.metal} face="top" points={ring([LAMP_AT[0], LAMP_AT[1] + 0.024, LAMP_AT[2]], 0.12, [1, 0, 0], [0, 0, 1])} />
        <polyline className="cs-poster-arm" points={`${spot([LAMP_AT[0], LAMP_AT[1] + 0.03, LAMP_AT[2]])} ${spot(armTop)}`} style={{ "--c": SET.metal } as CSSProperties} />
        <Poly fill={SET.shade} face="top" points={[wideRim[0], wideRim[10], narrowRim[10], narrowRim[0]]} />
        <Poly fill={SET.shade} face="top" points={[wideRim[5], wideRim[15], narrowRim[15], narrowRim[5]]} />
        <Poly fill={SET.shade} face="top" points={narrowRim} />
        <Poly fill={SET.shade} face="z" points={wideRim} />
      </svg>
    </div>
  );
}
