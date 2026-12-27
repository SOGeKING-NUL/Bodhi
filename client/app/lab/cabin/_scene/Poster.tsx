import { useState } from "react";
import { PAINT, SET, type SetName } from "../_ui/paint";
import { BLIND, CHAIR_PARTS, CLOCK_AT, GLOW_FROM, DESK_Y, DOOR, DOOR_PARTS, FRONT, HER_CHAIR_Z, KEY_FROM, LAMP_AT, LAMP_TURN, LAPTOP, LAPTOP_BASE, LIGHT, POLISH, POOL_AT, ROOM, ROOM_PARTS, STANDING, SUN, TUBE, VISITOR_PARTS, WALL_H, WINDOW, place, turner, type Part, type Tone, type V3 } from "./set";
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

/* How much of its own colour a face shows as the scene opens: Lambert's rule with the lights of Cabin.tsx, for each time of day,
   in each of red, green and blue, because the light at dusk is not white. Written into the page as --f-top-r and the rest;
   scene.css multiplies each polygon's colour by them in linear light (and, where a browser cannot, darkens it by their average). */
type Face = "top" | "z" | "x" | "shadow" | "flat";
const linear = (hex: string) => [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
const SUNWARD = unit(KEY_FROM);
const TO_EYE = unit(sub(EYE, LOOK)), GLOW = unit(GLOW_FROM);
/** How dark the corner of a wall and the floor is, as build.ts shades it, for the bands the poster draws there. */
const NOOK = 0.15;
const shades = (l: (typeof LIGHT)[keyof typeof LIGHT]) => {
  const [cool, warm, over, under] = [l.cool, l.warm, l.over, l.under].map(linear), at = (k: readonly number[]) => k[0] + (k[1] - k[0]) * l.lit;
  const face = (name: string, n: V3, key = 1) => {
    const f = [0, 1, 2].map((c) => (key * at(l.key) * (cool[c] + (warm[c] - cool[c]) * l.lit) * Math.max(0, dot(n, SUNWARD)) + at(l.sky) * (under[c] + (over[c] - under[c]) * (0.5 + 0.5 * n[1]))) / Math.PI);
    // the sheen of Cabin.tsx's shader as this camera sees it: what a face mirrors, to be multiplied by how polished its part is
    const k = dot(n, TO_EYE), back: V3 = [2 * k * n[0] - TO_EYE[0], 2 * k * n[1] - TO_EYE[1], 2 * k * n[2] - TO_EYE[2]], up = Math.min(1, Math.max(0, (back[1] + 0.15) / 0.65));
    const q = [0, 1, 2].map((c) => (0.04 + 0.55 * (1 - Math.max(k, 0)) ** 3) * (under[c] * 0.35 + (over[c] * 0.9 - under[c] * 0.35) * up * up * (3 - 2 * up)) + Math.max(0, dot(back, GLOW)) ** 15 * over[c] * l.glow);
    return `--f-${name}:${Math.min(100, (100 * (f[0] + f[1] + f[2])) / 3).toFixed(1)}%;` + f.map((v, c) => `--f-${name}-${"rgb"[c]}:${v.toFixed(3)};--q-${name}-${"rgb"[c]}:${q[c].toFixed(3)};`).join("");
  };
  // how much darker the floor is where the key light does not reach it, as the eye sees it: laid over floor and rug alike
  const sky = at(l.sky), dim = 1 - (sky / (sky + at(l.key) * SUNWARD[1])) ** (1 / 2.2);
  return `${face("top", [0, 1, 0])}${face("z", [0, 0, 1])}${face("x", [1, 0, 0])}${face("shadow", [0, 1, 0], 0)}--dim:${dim.toFixed(3)};--sun:${l.sun};--pool:${l.pool * l.lit};--tube:${l.tube};--nook:${NOOK}`;
};
const SHADES = `.cs-scene{${shades(LIGHT.light)}}[data-theme="dusk"] .cs-scene{${shades(LIGHT.dusk)}}[data-theme="dark"] .cs-scene{${shades(LIGHT.dark)}}`;
const tone = (name: Tone) => (name in PAINT ? PAINT[name as keyof typeof PAINT] : SET[name as SetName]);

/* The drawing is written as one string of SVG and set in the page whole: some four hundred polygons that React need not
   build, compare or keep. Every colour in it is a CSS variable or a hex of our own. */
const poly = (points: V3[], face: Face = "flat", fill?: string, opacity?: number | string) =>
  `<polygon class="${face[0]}" points="${points.map(spot).join(" ")}"${fill ? ` style="--c:${fill}${opacity === undefined ? "" : `;opacity:${opacity}`}"` : ""}/>`;
/** A part's faces. They share its colour and its polish, so those are written once. */
const faces = (s: Solid) => `<g style="--c:${s.faces[0]?.fill}${s.polish ? `;--p:${s.polish}` : ""}">${s.faces.map((f) => poly(f.points, f.face)).join("")}</g>`;
/** The shading the 3D set bakes into the room's corners, for one of them: a band from the line a to b, darkest on it, gone `reach` away along `out`. */
const band = (id: number, a: V3, b: V3, out: V3, reach = 0.5) => {
  const far = (p: V3): V3 => [p[0] + out[0] * reach, p[1] + out[1] * reach, p[2] + out[2] * reach];
  const [A, B, C] = [a, b, far(a)].map((p) => see(p).map((n) => n * 1000)), along = [B[0] - A[0], B[1] - A[1]], k = ((C[0] - A[0]) * along[0] + (C[1] - A[1]) * along[1]) / (along[0] ** 2 + along[1] ** 2);
  const to = [C[0] - along[0] * k, C[1] - along[1] * k].map((n) => n.toFixed(1));
  return `<linearGradient id="cs-nook-${id}" gradientUnits="userSpaceOnUse" x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${to[0]}" y2="${to[1]}"><stop stop-opacity="var(--nook)"/><stop offset="1" stop-opacity="0"/></linearGradient>`
    + `<polygon points="${[a, b, far(b), far(a)].map(spot).join(" ")}" style="fill:url(#cs-nook-${id});stroke:none"/>`;
};

/* A part as the camera sees it: the faces turned towards it, and the box it fills, for putting the parts in order. */
interface Solid { faces: { points: V3[]; face: Face; fill: string }[]; polish: number; all: V3[]; lo: V3; hi: V3; box: [number, number, number, number]; far: number }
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
  return { faces, polish: POLISH[p.kind ?? "paint"], all, lo: [span(0, Math.min), span(1, Math.min), span(2, Math.min)], hi: [span(0, Math.max), span(1, Math.max), span(2, Math.max)], box: [Math.min(...flat.map((f) => f[0])), Math.min(...flat.map((f) => f[1])), Math.max(...flat.map((f) => f[0])), Math.max(...flat.map((f) => f[1]))], far: dot(sub(mid, EYE), AHEAD) };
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

const { z0, z1, y0, y1 } = WINDOW, zm = (z0 + z1) / 2, open = y1 - BLIND;
const clock: V3 = [CLOCK_AT[0], CLOCK_AT[1], CLOCK_AT[2] + 0.045];
const DRAWING = [
  // outside the window, then the shell, which hides all of it but what shows through the opening
  poly(pane(z0 - 0.6, z1 + 0.5, y0 - 0.4, y1 + 0.2), "flat", SET.skyHigh),
  poly(pane(z0 - 0.6, z1 + 0.5, y0 - 0.4, y0 + 0.55), "flat", SET.skyLow),
  poly(pane(z0 - 0.6, zm, y0 - 0.4, y0 + 0.2), "flat", SET.skyline),
  poly(pane(zm, z1 + 0.5, y0 - 0.4, y0 + 0.5), "flat", SET.skyline),
  ...SHELL.map(faces),
  ...([[[-ROOM, 0, -ROOM], [-ROOM, 0, FRONT], [0, 1, 0]], [[-ROOM, 0, -ROOM], [DOOR.x0 - 0.09, 0, -ROOM], [0, 1, 0]], [[-ROOM, 0, -ROOM], [-ROOM, WALL_H, -ROOM], [0, 0, 1]], [[-ROOM, 0, -ROOM], [-ROOM, WALL_H, -ROOM], [1, 0, 0]],
    [[-ROOM, 0, -ROOM], [-ROOM, 0, FRONT], [1, 0, 0]], [[-ROOM, 0, -ROOM], [ROOM, 0, -ROOM], [0, 0, 1]]] as [V3, V3, V3][]).map(([a, b, out], i) => band(i, a, b, out)),
  `<g class="cs-poster-shade" style="opacity:var(--dim)">${SHADOWS.map((points) => poly(points, "flat", "black")).join("")}</g>`,
  ...[[z0, zm - 0.05], [zm + 0.05, z1]].map(([a, b]) => poly([fall(y0, a), fall(y0, b), fall(open, b), fall(open, a)], "flat", `color-mix(in srgb, ${SET.sun}, white 75%)`, "calc(var(--sun) * 1.35)")),
  ...SOLIDS.map(faces),
  poly(ring(POOL_AT, 0.36, [1, 0, 0], [0, 0, 1]), "flat", SET.lamp, "calc(var(--pool) * .55)"),
  poly([[-ROOM + 0.07, TUBE.y - 0.03, TUBE.z0], [-ROOM + 0.07, TUBE.y - 0.03, TUBE.z1], [-ROOM + 0.07, TUBE.y + 0.03, TUBE.z1], [-ROOM + 0.07, TUBE.y + 0.03, TUBE.z0]], "flat", SET.tube, "var(--tube)"),
  poly(ring(clock, 0.165, [1, 0, 0], [0, 1, 0]), "z", PAINT.frames),
  poly(ring(clock, 0.145, [1, 0, 0], [0, 1, 0]), "z", SET.paper),
  // the desk lamp: its foot, its arm, its shade
  poly(ring([LAMP_AT[0], LAMP_AT[1] + 0.024, LAMP_AT[2]], 0.12, [1, 0, 0], [0, 0, 1]), "top", SET.metal),
  `<polyline class="cs-poster-arm" points="${spot([LAMP_AT[0], LAMP_AT[1] + 0.03, LAMP_AT[2]])} ${spot(armTop)}" style="--c:${SET.metal}"/>`,
  poly([wideRim[0], wideRim[10], narrowRim[10], narrowRim[0]], "top", SET.shade),
  poly([wideRim[5], wideRim[15], narrowRim[15], narrowRim[5]], "top", SET.shade),
  poly(narrowRim, "top", SET.shade),
  poly(wideRim, "z", SET.shade),
].join("");

/* One object for the life of the page: React sets the markup again whenever it is given a new one, and the scene's words change ten times a scroll. */
const HTML = { __html: DRAWING };

/** Once it has faded out, its drawing is taken off the page: four hundred shapes that would otherwise be restyled with everything else.
    The box itself stays, laid out, because the 3D camera measures it whenever the stage changes size. */
export function Poster({ gone }: { gone?: boolean }) {
  const [away, setAway] = useState(false);
  if (!gone && away) setAway(false); // the 3D picture was lost: the drawing is wanted again
  return (
    <div className="cs-poster" data-gone={gone ? "" : undefined} onTransitionEnd={gone ? () => setAway(true) : undefined}>
      {!away && (
        <>
          <style>{SHADES}</style>
          <svg viewBox={[MODEL.x, MODEL.y, MODEL.w, MODEL.h].map((n) => n * 1000).join(" ")} aria-hidden dangerouslySetInnerHTML={HTML} />
        </>
      )}
    </div>
  );
}
