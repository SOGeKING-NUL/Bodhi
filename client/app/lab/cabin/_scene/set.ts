import type { PAINT, SetName } from "../_ui/paint";

/* The cabin's measurements, in metres, y up, the desk at the origin. Plain data: the 3D set and the
   SVG poster are both built from this file, so they stay the same room. Colours are names here: the poster
   looks them up as CSS variables, the 3D set as the hexes of the variant on screen. */

export type V3 = readonly [number, number, number];
export type Tone = SetName | keyof typeof PAINT;
/** What a part is made of. It decides the surface it is given and how far its edges are eased. */
export type Kind = "paint" | "wood" | "cloth" | "steel" | "floor" | "glass";
/** A picture drawn on a part's broad face (textures.ts draws them all on one sheet). */
export type Art = "plate" | "clock" | "calendar" | "month" | "cert" | "sunrise" | "jaali" | "hills" | "resume" | "keys";
export interface Part {
  min: V3;
  max: V3;
  color: Tone;
  /** Paint unless said. */
  kind?: Kind;
  /** A box unless said. A tube stands on y, a dome sits on its flat side; both fill the box. */
  shape?: "tube" | "dome";
  /** A tube's top as a share of its bottom. Over 1, the bottom narrows instead. */
  taper?: number;
  /** How far the edges are eased, where the kind's own figure does not suit. */
  ease?: number;
  /** A flat box whose corners are rounded too, seen from above, by this much: a table top, a laptop. */
  corner?: number;
  /** `ease` is taken as written and may be as much as the part's thinnest half: a bar that is all roll, for capping a cut edge. */
  whole?: true;
  /** Turned about its middle: lean (about x), yaw (about y), roll (about z). Roll first, yaw last. */
  turn?: V3;
  /** The picture on its broad face: the + side of its thinnest axis, before it is turned. */
  art?: Art;
  /** Only its picture is drawn: the part itself is not there. */
  bare?: true;
  /** Too small to be drawn on the poster. */
  fine?: boolean;
  /** Walls and the floor only catch shadows. If they cast them too, a seam shows wherever two boxes meet. */
  cast?: false;
}
type More = Omit<Part, "min" | "max" | "color">;
const box = (min: V3, max: V3, color: Tone, more?: More): Part => ({ min, max, color, ...more });
/** A part by its middle and its size. */
const at = ([x, y, z]: V3, [w, h, d]: V3, color: Tone, more?: More) => box([x - w / 2, y - h / 2, z - d / 2], [x + w / 2, y + h / 2, z + d / 2], color, more);

/** A turn as a function of a point: roll, then lean, then yaw. The poster and the 3D set both use it. */
export function turner([lean, yaw, roll]: V3) {
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(lean), Math.sin(lean), Math.cos(yaw), Math.sin(yaw), Math.cos(roll), Math.sin(roll)];
  return ([x, y, z]: V3): V3 => {
    const [x1, y1] = [x * cz - y * sz, x * sz + y * cz];
    const [y2, z2] = [y1 * cx - z * sx, y1 * sx + z * cx];
    return [x1 * cy + z2 * sy, y2, z2 * cy - x1 * sy];
  };
}
/** Parts made about the origin, turned about y and set down somewhere. */
export function place(parts: Part[], [x, y, z]: V3, yaw = 0): Part[] {
  const spin = turner([0, yaw, 0]);
  return parts.map((p) => {
    const mid: V3 = [(p.min[0] + p.max[0]) / 2, (p.min[1] + p.max[1]) / 2, (p.min[2] + p.max[2]) / 2], to = spin(mid);
    const d = [x + to[0] - mid[0], y, z + to[2] - mid[2]];
    const moved = { ...p, min: [p.min[0] + d[0], p.min[1] + d[1], p.min[2] + d[2]], max: [p.max[0] + d[0], p.max[1] + d[1], p.max[2] + d[2]] } as const;
    return yaw ? { ...moved, turn: [p.turn?.[0] ?? 0, (p.turn?.[1] ?? 0) + yaw, p.turn?.[2] ?? 0] } : moved;
  });
}

const wood: More = { kind: "wood" }, steel: More = { kind: "steel" }, cloth: More = { kind: "cloth" };
const tiny: More = { fine: true }, flat: More = { ease: 0, fine: true };
const tube: More = { shape: "tube" }, FACING: V3 = [Math.PI / 2, 0, 0]; // a tube or a disc turned to face the room from the back wall

/* The light. The key stands high at the left front in all three times of day: the side the window and the tube light are on.
   `key` and `sky` are strengths before and after the desk lamp comes on. By day the lamp adds little; at night it lifts the room.
   `sun` is the patch of sunlight on the floor, `tube` the tube light on the wall, `blob` the soft shadow under what stands on the floor,
   `lit` how far the desk lamp is already on when the scene opens (at dusk somebody has just switched it on),
   and `glow` how bright the window, or at night the tube light, shows in whatever is polished. */
export const KEY_FROM: V3 = [-3.4, 8, 4.8];
/** How polished each kind of surface is: how much of the window, the tube light and the bright room it mirrors. */
export const POLISH: Record<Kind, number> = { paint: 0.06, wood: 0.2, cloth: 0, steel: 0.5, floor: 0.22, glass: 0.5 };
/** The way to the window and the tube light from the middle of the room: what a polished surface mirrors. */
export const GLOW_FROM: V3 = [-0.9, 0.36, -0.24];
export const LIGHT = {
  light: { cool: "#FFFAF0", warm: "#FFF7E8", key: [1.7, 2.0], sky: [1.5, 1.7], over: "#F4FAF6", under: "#DDE3D6", pool: 0.5, wedge: 0.5, sun: 0.62, tube: 0, blob: 0.2, lit: 0, glow: 0.5 },
  dusk: { cool: "#E9E6F0", warm: "#FFEBCB", key: [1.0, 1.75], sky: [2.0, 2.2], over: "#EFEAF2", under: "#D8D5D2", pool: 0.72, wedge: 0.6, sun: 0, tube: 0, blob: 0.26, lit: 0.4, glow: 0.3 },
  dark: { cool: "#EEF2EE", warm: "#FFE9C6", key: [1.5, 2.2], sky: [1.55, 2.3], over: "#EDEFEC", under: "#CFCCC4", pool: 0.85, wedge: 0.5, sun: 0, tube: 1, blob: 0.3, lit: 0, glow: 0.35 },
} as const;

/* The brief asks for an 8 m floor and 4.2 m walls. That much empty floor pushed the figures down to a few pixels
   in shot A, so the room is 6.6 by 5.6 m and 3.2 m high, cut away closer on the side the words stand on. */
export const ROOM = 3.3; // to the left, right and back walls
export const FRONT = 2.3; // to the edge on your side
export const WALL_H = 3.2;
const T = 0.25; // wall and floor thickness, seen where the model is cut away
const DADO = 1.02;
const L = -ROOM, B = -ROOM; // the faces of the left and the back wall
export const DOOR = { x0: 1.2, x1: 2.4, h: 2.3, z: -ROOM - 0.06, thick: 0.06 };
export const WINDOW = { z0: -2.3, z1: 0.1, y0: 1.2, y1: 2.65 };
/** How far the cane blind is let down over the window. */
export const BLIND = 0.5;
/** The way the sun comes in at the window: across the room and towards you. */
export const SUN: V3 = [0.62, -0.6, 0.5];
export const TUBE = { y: 2.95, z0: -1.75, z1: -0.45 };
/** Over the calendar, where you see it from your seat, clear of the page's header there. */
export const CLOCK_AT: V3 = [0.5, 2.36, B];

export const DESK_Y = 0.95;
export const SEAT_Y = 0.48;
export const HER_CHAIR_Z = -1.0;
export const YOUR_CHAIR_Z = 1.25;

const shell: More = { cast: false, ease: 0 };
/** A wall as three stacked boxes: dado, rail, upper wall. The rail stands a little proud on the room's side. */
const wall = (min: V3, max: V3, [px, pz]: [number, number]): Part[] => [
  box(min, [max[0], Math.min(DADO, max[1]), max[2]], "rail", shell), // what shows between the strips of the panelling
  box([min[0], DADO, min[2]], [max[0] + px, DADO + 0.05, max[2] + pz], "rail", shell),
  box([min[0], DADO + 0.05, min[2]], max, "wall", shell),
];

/** The shell: floor, walls, skirting. Never moves, never casts a shadow. */
/* The walls' cut tops are rounded by a capping piece: one bar along each wall, twice the roll high and rounded right through, so its upper half
   is the roll and its lower half is inside the wall. The walls stop one roll short of WALL_H under it, so the stacked boxes show no groove.
   The back wall's bar starts two rolls inside the left one's: its end is under that one's top, and its top covers that one's inner roll. */
const CAP = 0.028, WT = WALL_H - CAP, capping: More = { cast: false, ease: CAP, whole: true };
/** The panelling under the rail: upright strips, one hand apart, standing a little proud of the wall. */
const REED = { step: 0.12, wide: 0.094, proud: 0.016 }, reeds = (from: number, to: number, strip: (a: number, b: number) => Part): Part[] => {
  const n = Math.max(1, Math.round((to - from) / REED.step)), step = (to - from) / n;
  return Array.from({ length: n }, (_, i) => strip(from + step * (i + 0.5) - REED.wide / 2, from + step * (i + 0.5) + REED.wide / 2));
};
const strip: More = { cast: false, ease: 0.003 };
/** A wall's cut end, capped the same way: a bar for each of the wall's three bands. Each runs a roll into its neighbours, so its rounded ends are inside them
    and the bands meet without a groove. The lowest runs a roll into the floor, the highest ends in the roll of the wall's top. */
const wallEnd = (min: V3, max: V3): Part[] => ([[-CAP, DADO + CAP, "wallLow"], [DADO - CAP, DADO + 0.05 + CAP, "rail"], [DADO + 0.05 - CAP, WALL_H, "wall"]] as const)
  .map(([y0, y1, tone]) => box([min[0], y0, min[2]], [max[0], y1, max[2]], tone, capping));
const slab: More = { ...shell, kind: "floor" }, nosing: More = { ...capping, kind: "floor" };
/** The rug under the desk: a flat weave with a border and a stripe at each end. It belongs to the shell, so that the poster lays the shadows and the sunlight over it. */
const RUG = { x: 1.95, z0: -1.75, z1: 1.8 }, woven: More = { kind: "cloth", ease: 0, cast: false };
export const ROOM_PARTS: Part[] = [
  /* The floor slab, and its two cut edges that are seen (yours and the right): the slab stops a roll short, a fascia carries its cut face on below the roll,
     a bar that is all roll runs along the top of each, and a post that is all roll stands at the corner between them. */
  box([L - T, -T, B - T], [ROOM - CAP, 0, FRONT - CAP], "floor", slab),
  box([L - T, -T, FRONT - 2 * CAP], [ROOM - CAP, -CAP, FRONT], "floor", slab),
  box([ROOM - 2 * CAP, -T, B - T], [ROOM, -CAP, FRONT - CAP], "floor", slab),
  box([L - T, -2 * CAP, FRONT - 2 * CAP], [ROOM, 0, FRONT], "floor", nosing),
  box([ROOM - 2 * CAP, -2 * CAP, B - T], [ROOM, 0, FRONT], "floor", nosing),
  box([ROOM - 2 * CAP, -T, FRONT - 2 * CAP], [ROOM, 0, FRONT], "floor", nosing),
  // the left wall, round the window
  ...wall([L - T, 0, B - T], [L, WT, WINDOW.z0], [0.012, 0]),
  ...wall([L - T, 0, WINDOW.z0], [L, WINDOW.y0, WINDOW.z1], [0.012, 0]),
  box([L - T, WINDOW.y1, WINDOW.z0], [L, WT, WINDOW.z1], "wall", shell),
  ...wall([L - T, 0, WINDOW.z1], [L, WT, FRONT - CAP], [0.012, 0]),
  box([L - T, WALL_H - 2 * CAP, B - T], [L, WALL_H, FRONT], "wall", capping),
  ...wallEnd([L - T, 0, FRONT - 2 * CAP], [L, 0, FRONT]),
  // the back wall, round the door
  ...wall([L, 0, B - T], [DOOR.x0, WT, B], [0, 0.012]),
  box([DOOR.x0, DOOR.h, B - T], [DOOR.x1, WT, B], "wall", shell),
  ...wall([DOOR.x1, 0, B - T], [ROOM - CAP, WT, B], [0, 0.012]),
  box([L - 2 * CAP, WALL_H - 2 * CAP, B - T], [ROOM, WALL_H, B], "wall", capping),
  ...wallEnd([ROOM - 2 * CAP, 0, B - T], [ROOM, 0, B]),
  ...reeds(L + 0.03, DOOR.x0 - 0.09, (a, b) => box([a, 0.1, B], [b, DADO, B + REED.proud], "wallLow", strip)),
  ...reeds(DOOR.x1 + 0.09, ROOM - 2 * CAP, (a, b) => box([a, 0.1, B], [b, DADO, B + REED.proud], "wallLow", strip)),
  ...reeds(B + 0.03, FRONT - 2 * CAP, (a, b) => box([L, 0.1, a], [L + REED.proud, DADO, b], "wallLow", strip)),
  box([L, 0, B], [L + 0.018, 0.11, FRONT - CAP], "rail", shell),
  box([L, 0, B], [DOOR.x0 - 0.09, 0.11, B + 0.018], "rail", shell),
  box([DOOR.x1 + 0.09, 0, B], [ROOM - CAP, 0.11, B + 0.018], "rail", shell),
  box([-RUG.x, 0, RUG.z0], [RUG.x, 0.006, RUG.z1], "rug", woven),
  ...[RUG.z0 + 0.09, RUG.z1 - 0.15].map((z) => box([-RUG.x + 0.09, 0.006, z], [RUG.x - 0.09, 0.0075, z + 0.06], "rugLine", woven)),
  ...[-RUG.x + 0.09, RUG.x - 0.15].map((x) => box([x, 0.006, RUG.z0 + 0.15], [x + 0.06, 0.0075, RUG.z1 - 0.15], "rugLine", woven)),
  ...[RUG.z0 + 0.22, RUG.z1 - 0.24].map((z) => box([-RUG.x + 0.22, 0.006, z], [RUG.x - 0.22, 0.0075, z + 0.02], "rugLine", { ...woven, fine: true })),
];

const WZ = (WINDOW.z0 + WINDOW.z1) / 2;
/** What the left wall carries. The key light comes from over that wall, which casts no shadow, so neither does anything on it:
    a blind with no wall behind it would throw its shadow across the room. */
const LEFT_WALL: Part[] = ([
  // window: a frame proud of the wall, a stone sill, a post and slim glazing bars set in the depth of the wall
  box([L, WINDOW.y1, WINDOW.z0 - 0.08], [L + 0.025, WINDOW.y1 + 0.08, WINDOW.z1 + 0.08], "frame"),
  box([L, WINDOW.y0, WINDOW.z0 - 0.08], [L + 0.025, WINDOW.y1, WINDOW.z0], "frame"),
  box([L, WINDOW.y0, WINDOW.z1], [L + 0.025, WINDOW.y1, WINDOW.z1 + 0.08], "frame"),
  box([L - T + 0.02, WINDOW.y0 - 0.045, WINDOW.z0 - 0.1], [L + 0.08, WINDOW.y0 + 0.012, WINDOW.z1 + 0.1], "bone"),
  box([L - 0.16, WINDOW.y0, WZ - 0.03], [L - 0.1, WINDOW.y1, WZ + 0.03], "frame"),
  ...[-0.6, 0.6].map((z) => box([L - 0.14, WINDOW.y0, WZ + z - 0.012], [L - 0.12, WINDOW.y1, WZ + z + 0.012], "frame", flat)),
  box([L - 0.142, WINDOW.y0 + 0.5, WINDOW.z0], [L - 0.118, WINDOW.y0 + 0.53, WINDOW.z1], "frame", flat),
  // the cane blind, let down a third of the way, rolled at its foot
  box([L + 0.025, WINDOW.y1 + 0.04, WINDOW.z0 - 0.04], [L + 0.06, WINDOW.y1 + 0.085, WINDOW.z1 + 0.04], "deskLeg", wood),
  box([L + 0.032, WINDOW.y1 - BLIND, WINDOW.z0 - 0.02], [L + 0.042, WINDOW.y1 + 0.04, WINDOW.z1 + 0.02], "wood", { kind: "wood", ease: 0 }),
  at([L + 0.06, WINDOW.y1 - BLIND, WZ], [0.085, WINDOW.z1 - WINDOW.z0 + 0.04, 0.085], "wood", { shape: "tube", kind: "wood", turn: FACING }),
  // tube light over the window: the fitting. The tube itself is in Cabin.tsx, because it glows.
  box([L, TUBE.y - 0.05, TUBE.z0 - 0.05], [L + 0.04, TUBE.y + 0.03, TUBE.z1 + 0.05], "bone"),
  // nearer you: three prints in one row, all of a size
  ...([[1.72, "sunrise"], [1.17, "jaali"], [0.62, "hills"]] as const).flatMap(([z, art]): Part[] => [
    box([L, 1.38, z - 0.22], [L + 0.026, 2.0, z + 0.22], "lacquer", { ease: 0.004 }),
    box([L + 0.026, 1.41, z - 0.19], [L + 0.028, 1.97, z + 0.19], "paper", { ease: 0, art }),
  ]),
] as Part[]).map((p): Part => ({ ...p, cast: false }));
/** What the back wall carries. */
const WALLS: Part[] = [
  ...LEFT_WALL,
  // back wall, left of her: two certificates
  ...[-1.72, -1.16].flatMap((x): Part[] => [
    box([x, 1.54, B], [x + 0.46, 1.87, B + 0.022], "deskLeg", wood),
    box([x + 0.03, 1.57, B + 0.022], [x + 0.43, 1.84, B + 0.024], "paper", { ease: 0, art: "cert" }),
  ]),
  // right of her: the calendar on its nail, and the switchboard by the door with its fan regulator and the wire's casing
  box([0.3, 1.42, B], [0.7, 2.06, B + 0.006], "paper", { ease: 0, art: "calendar" }),
  box([0.3, 2.045, B + 0.006], [0.7, 2.07, B + 0.014], "metal", { kind: "steel", fine: true }),
  box([0.86, 1.2, B], [1.08, 1.44, B + 0.03], "bone"),
  ...[0, 1, 2].map((k) => box([0.885 + 0.05 * k, 1.34, B + 0.03], [0.915 + 0.05 * k, 1.4, B + 0.038], "paper", tiny)),
  at([1.03, 1.27, B + 0.042], [0.06, 0.024, 0.06], "gadget", { ...tube, turn: FACING, fine: true }),
  box([0.957, 1.44, B], [0.983, WALL_H, B + 0.012], "bone", { ease: 0.003, fine: true }),
  // door frame, and the clock over the calendar
  box([DOOR.x0 - 0.09, 0, B], [DOOR.x0, DOOR.h + 0.09, B + 0.03], "deskLeg", wood),
  box([DOOR.x1, 0, B], [DOOR.x1 + 0.09, DOOR.h + 0.09, B + 0.03], "deskLeg", wood),
  box([DOOR.x0, DOOR.h, B], [DOOR.x1, DOOR.h + 0.09, B + 0.03], "deskLeg", wood),
  at([CLOCK_AT[0], CLOCK_AT[1], B + 0.022], [0.33, 0.044, 0.33], "frames", { ...tube, kind: "steel", turn: FACING, fine: true }),
  at([CLOCK_AT[0], CLOCK_AT[1], B + 0.045], [0.29, 0.004, 0.29], "paper", { ...tube, turn: FACING, art: "clock", fine: true }),
];

const FILES: Tone[] = ["ochre", "teal", "bone", "rose", "sky", "plum", "leaf"];
const AL = { x0: -3.2, x1: -2.18, z0: B + 0.02, z1: B + 0.38, h: 2.02 }; // the bookshelf
/** A row of books standing on a shelf from x on: each [colour, thickness, height]. The last one may lean on the rest. */
const row = (x: number, y: number, books: readonly (readonly [Tone, number, number])[]): Part[] => books.map(([c, w, h]) => {
  const from = x;
  x += w + 0.003;
  return box([from, y, AL.z0 + 0.08], [from + w, y + h, AL.z1 - 0.05 - (h * 7 % 0.03)], c, { ease: 0.003 });
});
const SHELVES = [0.52, 0.92, 1.3, 1.66];
const POT: V3 = [-2.9, 0, 0.36];
/** A leaf of the snake plant: a flattened spike, leaning out from the middle of the pot. */
const blade = (h: number, yaw: number, lean: number, color: Tone, out = 0.03): Part => {
  const up = turner([lean, yaw, 0]), mid = up([0, h / 2, 0]), foot = turner([0, yaw, 0])([0, 0, out]);
  return at([POT[0] + foot[0] + mid[0], 0.3 + mid[1], POT[2] + foot[2] + mid[2]], [0.085, h, 0.02], color, { shape: "tube", taper: 0.12, turn: [lean, yaw, 0], fine: true });
};
/** What stands on the floor against the walls. */
const FURNITURE: Part[] = [
  // the low cupboard under the window: three doors, files standing on it, a steel jug and its tumbler
  box([L + 0.03, 0, -2.18], [L + 0.46, 0.06, -0.07], "deskLeg", wood),
  box([L + 0.012, 0.06, -2.22], [L + 0.5, 0.7, -0.03], "desk", wood),
  box([L + 0.012, 0.7, -2.25], [L + 0.53, 0.74, 0], "deskLip", wood),
  ...[0, 1, 2].flatMap((k): Part[] => [
    box([L + 0.5, 0.11, -2.18 + 0.72 * k], [L + 0.512, 0.66, -1.5 + 0.72 * k], "deskLip", wood),
    at([L + 0.52, 0.42, -1.56 + 0.72 * k], [0.02, 0.07, 0.016], "metal", { kind: "steel", fine: true }),
  ]),
  ...FILES.map((c, i) => box([L + 0.07, 0.74, -2.12 + i * 0.074], [L + 0.33, 1.04 + (i % 3) * 0.022, -2.058 + i * 0.074], c, { ease: 0.005 })),
  at([L + 0.2, 0.89, -1.535], [0.26, 0.3, 0.05], "ochre", { turn: [-0.22, 0, 0], ease: 0.005 }),
  at([L + 0.26, 0.85, -0.72], [0.15, 0.22, 0.15], "tin", { ...tube, kind: "steel", taper: 0.8 }),
  at([L + 0.26, 0.972, -0.72], [0.115, 0.025, 0.115], "tin", { shape: "dome", kind: "steel", fine: true }),
  at([L + 0.3, 0.785, -0.5], [0.07, 0.09, 0.07], "tin", { ...tube, kind: "steel", taper: 1.2, fine: true }),
  // the bookshelf in the corner: lacquered like the desk, two doors below, books, a cup won and a small plant above
  box([AL.x0 + 0.03, 0, AL.z0], [AL.x1 - 0.03, 0.07, AL.z1 - 0.03], "key", { ease: 0 }),
  ...[AL.x0, AL.x1 - 0.034].map((x) => box([x, 0.07, AL.z0], [x + 0.034, AL.h, AL.z1], "lacquer", { kind: "steel", ease: 0.003 })),
  box([AL.x0 + 0.034, 0.07, AL.z0], [AL.x1 - 0.034, AL.h - 0.03, AL.z0 + 0.02], "lacquerLip", { kind: "steel", ease: 0 }),
  box([AL.x0, AL.h - 0.034, AL.z0], [AL.x1, AL.h, AL.z1], "lacquer", { kind: "steel", ease: 0.003 }),
  ...SHELVES.map((y) => box([AL.x0 + 0.034, y - 0.026, AL.z0 + 0.02], [AL.x1 - 0.034, y, AL.z1 - 0.012], "walnut", { kind: "wood", ease: 0.003 })),
  ...[0, 1].flatMap((k): Part[] => [
    box([AL.x0 + 0.04 + k * 0.473, 0.08, AL.z1 - 0.02], [AL.x0 + 0.507 + k * 0.473, 0.49, AL.z1 - 0.002], "lacquerLip", { kind: "steel", ease: 0.003 }),
    at([(AL.x0 + AL.x1) / 2 + (k ? 0.035 : -0.035), 0.4, AL.z1 + 0.006], [0.012, 0.09, 0.016], "metal", { kind: "steel", fine: true }),
  ]),
  ...row(AL.x0 + 0.05, SHELVES[0], [["teal", 0.05, 0.3], ["teal", 0.05, 0.3], ["teal", 0.05, 0.3], ["bone", 0.036, 0.27], ["ochre", 0.044, 0.31], ["rose", 0.03, 0.25], ["ink", 0.05, 0.29], ["bone", 0.04, 0.28], ["sky", 0.034, 0.3]]),
  at([-2.42, SHELVES[0] + 0.07, B + 0.2], [0.24, 0.14, 0.2], "rug", { kind: "cloth", ease: 0.006 }),
  ...row(-2.72, SHELVES[1], [["plum", 0.036, 0.27], ["bone", 0.05, 0.3], ["leaf", 0.03, 0.24], ["ochre", 0.04, 0.29], ["ink", 0.046, 0.3], ["rose", 0.034, 0.26], ["sky", 0.04, 0.28], ["bone", 0.03, 0.25], ["teal", 0.05, 0.31]]),
  at([-3.0, SHELVES[1] + 0.022, B + 0.21], [0.2, 0.044, 0.24], "ochre", { ease: 0.003 }),
  at([-3.0, SHELVES[1] + 0.06, B + 0.21], [0.18, 0.032, 0.22], "bone", { turn: [0, 0.1, 0], ease: 0.003 }),
  // the cup: a foot, a stem, a bowl
  at([-2.96, SHELVES[2] + 0.02, B + 0.22], [0.1, 0.04, 0.1], "ink", { ...tube, fine: true }),
  at([-2.96, SHELVES[2] + 0.075, B + 0.22], [0.026, 0.07, 0.026], "metal", { ...tube, kind: "steel", fine: true }),
  at([-2.96, SHELVES[2] + 0.17, B + 0.22], [0.13, 0.13, 0.13], "metal", { ...tube, kind: "steel", taper: 1.7 }),
  ...row(-2.74, SHELVES[2], [["ink", 0.05, 0.28], ["rose", 0.036, 0.25], ["bone", 0.044, 0.29], ["teal", 0.04, 0.26], ["ochre", 0.05, 0.28], ["plum", 0.03, 0.24]]),
  ...row(-3.14, SHELVES[3], [["bone", 0.05, 0.26], ["sky", 0.036, 0.24], ["ochre", 0.044, 0.27], ["ink", 0.03, 0.23], ["leaf", 0.04, 0.25]]),
  at([-2.45, SHELVES[3] + 0.06, B + 0.2], [0.13, 0.12, 0.13], "chai", { ...tube, taper: 1.25 }),
  ...[0, 1.3, 2.6, 3.9, 5.1].map((yaw) => { const up = turner([0.42, yaw, 0])([0, 0.09, 0]); return at([-2.45 + up[0], SHELVES[3] + 0.12 + up[1], B + 0.2 + up[2]], [0.05, 0.18, 0.014], "plantLight", { shape: "tube", taper: 0.12, turn: [0.42, yaw, 0], fine: true }); }),
  // the snake plant by the window
  at([POT[0], 0.012, POT[2]], [0.36, 0.024, 0.36], "chai", { ...tube, taper: 1.15, fine: true }),
  at([POT[0], 0.16, POT[2]], [0.33, 0.28, 0.33], "chai", { ...tube, taper: 1.32 }),
  at([POT[0], 0.3, POT[2]], [0.35, 0.036, 0.35], "chai", { ...tube, fine: true }),
  at([POT[0], 0.32, POT[2]], [0.29, 0.004, 0.29], "hair", { ...tube, fine: true }),
  ...([[0.92, 0.2, 0.05], [0.8, 1.5, 0.1], [0.7, 2.7, 0.13], [0.86, 3.9, 0.07], [0.6, 5.1, 0.2], [0.74, 0.9, 0.16], [0.52, 4.5, 0.24], [0.66, 2.1, 0.2], [0.44, 3.2, 0.3]] as const).map(([h, yaw, lean], i) => blade(h, yaw, lean, i % 3 ? "plant" : "plantLight", 0.02 + (i % 3) * 0.02)),
];

const PEDESTALS = [[-1.2, -0.52], [0.52, 1.2]] as const;
const lacquer: More = { kind: "steel", ease: 0.004 }, brass: More = { kind: "steel", ease: 0.002 };
const pull = (x: number, y: number, z: number): Part[] => [
  at([x, y, z + 0.016], [0.2, 0.014, 0.014], "metal", { kind: "steel", ease: 0.005, fine: true }),
  ...[-1, 1].map((s) => at([x + s * 0.08, y, z + 0.004], [0.012, 0.012, 0.02], "metalDark", { kind: "steel", ease: 0, fine: true })),
];
/** The shadow gap round a drawer front that faces you: a dark sheet behind it, 5 mm wider all round and 2 mm proud of the carcass. */
const gap = (min: V3, max: V3): Part => box([min[0] - 0.005, min[1] - 0.005, min[2]], [max[0] + 0.005, max[1] + 0.005, min[2] + 0.002], "key", { ease: 0, fine: true });
/** Upright reeds on a face, from one end to the other. */
const flutes = (from: number, to: number, step: number, one: (a: number, b: number) => Part): Part[] => { const n = Math.round((to - from) / step), s = (to - from) / n; return Array.from({ length: n }, (_, i) => one(from + s * i + 0.003, from + s * (i + 1) - 0.003)); };
const INLAY = { x: 1.12, z: 0.44 };
/** The desk: a lacquered body on a brass foot, drawers on your side as well as hers, reeded between them and at its ends; a walnut top with leather let into it. */
export const DESK_PARTS: Part[] = [
  ...PEDESTALS.flatMap(([x0, x1]): Part[] => [
    box([x0 + 0.03, 0, -0.45], [x1 - 0.03, 0.05, 0.45], "metalDark", brass),
    box([x0, 0.05, -0.48], [x1, 0.888, 0.48], "lacquer", lacquer),
    ...[[0.66, 0.862], [0.375, 0.64], [0.075, 0.355]].flatMap(([y0, y1]): Part[] => [
      gap([x0 + 0.025, y0, 0.48], [x1 - 0.025, y1, 0.496]),
      box([x0 + 0.025, y0, 0.48], [x1 - 0.025, y1, 0.496], "lacquerLip", { kind: "steel", ease: 0.0032 }),
      ...pull((x0 + x1) / 2, y1 - 0.055, 0.496),
    ]),
  ]),
  // between the pedestals: a shallow drawer over your knees, and the reeded panel that hides hers
  box([-0.52, 0.75, -0.46], [0.52, 0.888, 0.46], "lacquer", lacquer),
  gap([-0.49, 0.772, 0.46], [0.49, 0.868, 0.474]),
  box([-0.49, 0.772, 0.46], [0.49, 0.868, 0.474], "lacquerLip", { kind: "steel", ease: 0.0032 }),
  ...pull(0, 0.822, 0.474),
  box([-0.52, 0.12, 0.26], [0.52, 0.75, 0.28], "lacquer", { kind: "steel", ease: 0 }),
  ...flutes(-0.52, 0.52, 0.052, (a, b) => box([a, 0.13, 0.28], [b, 0.745, 0.296], "lacquerLip", { kind: "steel", ease: 0.0032, fine: true })),
  // the end you can see is reeded too
  ...flutes(-0.44, 0.44, 0.055, (a, b) => box([1.2, 0.09, a], [1.214, 0.85, b], "lacquerLip", { kind: "steel", ease: 0.003 })),
  // a brass line under the top, then the top itself, its corners rounded
  box([-1.235, 0.888, -0.535], [1.235, 0.9, 0.535], "metal", { kind: "steel", ease: 0 }),
  box([-1.3, 0.9, -0.6], [1.3, DESK_Y - 0.003, 0.6], "walnut", { kind: "wood", ease: 0.007, corner: 0.06 }),
  // the leather, with a brass line round it
  box([-INLAY.x - 0.012, DESK_Y - 0.004, -INLAY.z - 0.012], [INLAY.x + 0.012, DESK_Y - 0.0015, INLAY.z + 0.012], "metal", { kind: "steel", ease: 0, corner: 0.03, fine: true }),
  box([-INLAY.x, DESK_Y - 0.004, -INLAY.z], [INLAY.x, DESK_Y, INLAY.z], "leather", { ease: 0, corner: 0.022 }),
];

export const LAPTOP = { x: -0.5, z0: -0.15, slide: 0.35, w: 0.62, d: 0.42, base: 0.025, lid: 0.014, screenW: 0.56, screenH: 0.35, open: 105 };
/* The keyboard, row by row from the back: what is on each key and how many keys wide it is. A row is fifteen wide. */
const KEY_ROWS: [string, number][][] = [
  [["esc", 1.5], ...["F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12"].map((k): [string, number] => [k, 1]), ["", 1.5]],
  [..."`1234567890-=".split("").map((k): [string, number] => [k, 1]), ["delete", 2]],
  [["tab", 1.5], ..."QWERTYUIOP[]".split("").map((k): [string, number] => [k, 1]), ["\\", 1.5]],
  [["caps", 1.75], ..."ASDFGHJKL;'".split("").map((k): [string, number] => [k, 1]), ["return", 2.25]],
  [["shift", 2.25], ..."ZXCVBNM,./".split("").map((k): [string, number] => [k, 1]), ["shift", 2.75]],
  [["fn", 1], ["ctrl", 1], ["alt", 1.25], ["", 6.5], ["alt", 1.25], ["ctrl", 1], ["\u2039", 1], ["\u02C4", 1], ["\u203A", 1]],
];
/** Where the keys lie on the base, in metres: the well they stand in. The letters (textures.ts) are drawn over the same rectangle. */
export const KEYS = { x: 0.255, z0: -0.158, z1: 0.062, gap: 0.0036 };
export interface Key { x: number; z: number; w: number; d: number; label: string }
export const KEY_CAPS: Key[] = (() => {
  const unit = (KEYS.x * 2) / 15, deep = (KEYS.z1 - KEYS.z0) / 5.55; // the back row is about half as deep as the others
  let z = KEYS.z0;
  return KEY_ROWS.flatMap((keys, r) => {
    const d = r ? deep : deep * 0.55, at = z;
    let x = -KEYS.x;
    z += d;
    return keys.map(([label, wide]) => { const from = x; x += wide * unit; return { x: from + (wide * unit) / 2, z: at + d / 2, w: wide * unit - KEYS.gap, d: d - KEYS.gap, label }; });
  });
})();
const TOP = LAPTOP.base, alloy: More = { kind: "steel", ease: 0.0018 }, bare: More = { kind: "steel", ease: 0, fine: true };
/** The laptop at its own origin: its +z is the side you type from. The lid is hinged at its back edge. */
export const LAPTOP_BASE: Part[] = [
  box([-LAPTOP.w / 2, 0.003, -LAPTOP.d / 2], [LAPTOP.w / 2, TOP, LAPTOP.d / 2], "laptopBase", { ...alloy, corner: 0.022 }),
  // four rubber feet, and what is let into its sides: two ports and a card slot on each
  ...[-1, 1].flatMap((x) => [-1, 1].map((z) => at([x * 0.26, 0.0015, z * 0.17], [0.03, 0.003, 0.03], "key", { ...tube, fine: true }))),
  ...[-1, 1].flatMap((s) => [[-0.13, 0.022], [-0.09, 0.022], [-0.035, 0.036]].map(([z, d]) => at([s * LAPTOP.w / 2, 0.013, z], [0.001, 0.007, d], "key", flat))),
  // the well, the keys in it, the letters on them
  box([-KEYS.x - 0.004, TOP - 0.001, KEYS.z0 - 0.004], [KEYS.x + 0.004, TOP + 0.0004, KEYS.z1 + 0.004], "laptopShade", { ...bare, corner: 0.006 }),
  ...KEY_CAPS.map((k) => at([k.x, TOP + 0.0018, k.z], [k.w, 0.0036, k.d], "key", { ease: 0.0004, fine: true })),
  { ...box([-KEYS.x, TOP + 0.0036, KEYS.z0], [KEYS.x, TOP + 0.0037, KEYS.z1], "key", { ease: 0, fine: true, art: "keys" }), bare: true },
  // a speaker's grille down each side of them, and the trackpad with the line round it
  ...[-1, 1].flatMap((s) => Array.from({ length: 14 }, (_, i) => at([s * 0.283, TOP + 0.0003, KEYS.z0 + 0.012 + i * 0.0152], [0.022, 0.0006, 0.004], "key", flat))),
  box([-0.092, TOP - 0.001, 0.078], [0.092, TOP + 0.0004, 0.196], "laptopShade", { ...bare, corner: 0.009 }),
  box([-0.0905, TOP - 0.001, 0.0795], [0.0905, TOP + 0.0007, 0.1945], "laptop", { ...bare, corner: 0.008 }),
  // the notch your finger opens it by
  box([-0.045, TOP - 0.004, LAPTOP.d / 2 - 0.004], [0.045, TOP + 0.0003, LAPTOP.d / 2 + 0.0003], "laptopShade", bare),
];
export const LAPTOP_LID: Part[] = [
  box([-LAPTOP.w / 2, 0, 0.004], [LAPTOP.w / 2, LAPTOP.lid, LAPTOP.d], "laptop", { ...alloy, corner: 0.022 }),
  // the glass round the screen, edge to edge, and the camera over it
  box([-LAPTOP.w / 2 + 0.006, -0.0005, 0.012], [LAPTOP.w / 2 - 0.006, 0.001, LAPTOP.d - 0.006], "key", { ease: 0, corner: 0.017, fine: true }),
  at([0, -0.0008, LAPTOP.d - 0.02], [0.008, 0.0008, 0.008], "lacquerLip", { ...tube, fine: true }),
  // the hinge it turns on
  at([0, 0.001, 0], [0.013, 0.46, 0.013], "key", { ...tube, turn: [0, 0, Math.PI / 2], fine: true }),
  at([0, LAPTOP.lid, LAPTOP.d / 2], [0.07, 0.0012, 0.07], "laptopShade", { ...tube, kind: "steel", fine: true }), // the maker's mark
];

/** The lamp stands at the corner nearest shot A, so it never hides her, and leans in over the nameplate. */
export const LAMP_AT: V3 = [1.08, DESK_Y, 0.36];
export const LAMP_TURN = 0.25;
export const POOL_AT: V3 = [0.4, DESK_Y + 0.004, 0.12];
export const PLATE_AT: V3 = [0.22, DESK_Y, 0.43];
const D = DESK_Y;
const FOLDERS: [Tone, number, number][] = [["teal", 0, 0], ["bone", 0.09, 0.012], ["ochre", -0.07, -0.008]];
/** What the desk carries. */
const THINGS: Part[] = [
  // her side: your resume under a glass paperweight, her pen, her coffee in a steel tumbler and its saucer
  at([0.2, D + 0.0015, -0.14], [0.21, 0.003, 0.297], "bone", { turn: [0, 0.16, 0], ease: 0, art: "resume" }),
  at([0.27, D + 0.021, -0.04], [0.07, 0.036, 0.07], "teal", { shape: "dome", kind: "steel", fine: true }),
  at([0.06, D + 0.009, -0.2], [0.011, 0.14, 0.011], "ink", { ...tube, turn: [Math.PI / 2, 0.6, 0], fine: true }),
  at([0.68, D + 0.016, -0.3], [0.14, 0.032, 0.14], "tin", { ...tube, kind: "steel", taper: 1.4, fine: true }),
  at([0.68, D + 0.064, -0.3], [0.078, 0.1, 0.078], "tin", { ...tube, kind: "steel", taper: 1.22, fine: true }),
  at([0.68, D + 0.113, -0.3], [0.066, 0.004, 0.066], "chai", { ...tube, fine: true }),
  // a small plant in a brass pot, and a pen stand
  at([0.8, D + 0.035, 0.1], [0.1, 0.07, 0.1], "metal", { ...tube, kind: "steel", taper: 1.2, fine: true }),
  at([0.8, D + 0.0705, 0.1], [0.09, 0.002, 0.09], "hair", { ...tube, fine: true }),
  ...[[0.15, 0], [0.4, 0.7], [0.45, 1.9], [0.4, 3.1], [0.45, 4.2], [0.4, 5.4], [0.7, 1.3], [0.7, 2.6], [0.7, 3.7], [0.7, 4.9], [0.7, 0.1]].map(([lean, yaw], i) => { const up = turner([lean, yaw, 0])([0, 0.045, 0]); return at([0.8 + up[0], D + 0.07 + up[1], 0.1 + up[2]], [0.034, 0.09, 0.012], i % 2 ? "plant" : "plantLight", { shape: "tube", taper: 0.15, turn: [lean, yaw, 0], fine: true }); }),
  at([1.0, D + 0.05, -0.34], [0.085, 0.1, 0.085], "shadeDark", { ...tube, fine: true }),
  ...([["ink", 0.1, 0.4], ["rose", -0.12, 1.9], ["sky", 0.08, 3.4], ["ochre", -0.1, 5]] as const).map(([c, lean, yaw]) => at([1.0 + Math.sin(yaw) * 0.015, D + 0.115, -0.34 + Math.cos(yaw) * 0.015], [0.01, 0.15, 0.01], c, { ...tube, turn: [lean, yaw, 0], fine: true })),
  // on her right: three books with a pair of notes on them, and a desk calendar
  ...place([
    // each book: a cover, its pages a little in from three sides, a cover
    ...FOLDERS.flatMap(([c, yaw, dx], i) => { const w = 0.24 - i * 0.015, d = 0.33 - i * 0.03, y = i * 0.037; return place([
      at([0, 0.002, 0], [w, 0.004, d], c, { ease: 0.0008, fine: i > 0 }),
      at([0.004, 0.018, 0], [w - 0.014, 0.028, d - 0.012], "paper", { ease: 0, fine: i > 0 }),
      at([-w / 2 + 0.003, 0.018, 0], [0.006, 0.036, d], c, { ease: 0.001, fine: true }),
      at([0, 0.034, 0], [w, 0.004, d], c, { ease: 0.0008, fine: i > 0 }),
    ], [dx, y, 0], yaw); }),
    at([0.01, 0.1125, 0.02], [0.075, 0.003, 0.075], "roseLight", { turn: [0, 0.2, 0], ease: 0, fine: true }),
  ], [-0.99, D, -0.2], -0.1),
  ...place([
    at([0, 0.071, 0.026], [0.2, 0.15, 0.004], "paper", { turn: [-0.36, 0, 0], ease: 0, art: "month", fine: true }),
    at([0, 0.071, -0.026], [0.2, 0.15, 0.004], "bone", { turn: [0.36, 0, 0], ease: 0, fine: true }),
    at([0, 0.142, 0], [0.012, 0.2, 0.012], "gadget", { ...tube, turn: [0, 0, Math.PI / 2], fine: true }),
  ], [-0.98, D, 0.3], 0.3),
  // on the leather: a list, a card, a slip
  at([0.72, D + 0.0008, 0.35], [0.2, 0.0016, 0.14], "paper", { ...flat, turn: [0, -0.08, 0] }),
  at([-0.42, D + 0.0008, 0.37], [0.09, 0.0016, 0.055], "bone", { ...flat, turn: [0, 0.2, 0] }),
  at([-0.18, D + 0.0008, 0.36], [0.09, 0.0016, 0.09], "roseLight", { ...flat, turn: [0, -0.1, 0] }),
  // the nameplate, facing you: a wooden foot, a leaning face
  at([PLATE_AT[0], D + 0.008, PLATE_AT[2] - 0.01], [0.56, 0.016, 0.1], "plateBase", { ease: 0.004 }),
  at([PLATE_AT[0], D + 0.0759, PLATE_AT[2] - 0.0159], [0.54, 0.124, 0.024], "plate", { turn: [-0.26, 0, 0], ease: 0.003, art: "plate" }),
  // the lamp's foot, its arm and the cap of its shade. The shade and the bulb are in Cabin.tsx, because they light up.
  ...place([
    at([0, 0.012, 0], [0.25, 0.024, 0.25], "metal", { ...tube, kind: "steel", taper: 0.86, fine: true }),
    at([0, 0.034, 0], [0.07, 0.02, 0.07], "metalDark", { ...tube, kind: "steel", fine: true }),
    at([-0.1019, 0.2583, 0], [0.026, 0.5, 0.026], "metal", { ...tube, kind: "steel", turn: [0, 0, 0.42], fine: true }),
    at([-0.1707, 0.517, 0], [0.092, 0.012, 0.092], "shadeDark", { ...tube, turn: [0, 0, -0.83], fine: true }),
  ], LAMP_AT, LAMP_TURN),
];

/** Everything that never moves, as the 3D set draws it. */
export const STILL: Part[] = [...ROOM_PARTS, ...WALLS, ...FURNITURE, ...DESK_PARTS, ...THINGS];
/** The same without the shell, for the poster, which draws the shell first. */
export const STANDING: Part[] = [...WALLS, ...FURNITURE, ...DESK_PARTS, ...THINGS];

const leg = (x: number, z: number, h: number, t = 0.044): Part => box([x - t / 2, 0, z - t / 2], [x + t / 2, h, z + t / 2], "deskLeg", { kind: "wood", fine: h < 0.6 });
/** Her chair, at its own origin, facing +z: a wooden armchair with cushions. */
export const CHAIR_PARTS: Part[] = [
  ...[-1, 1].flatMap((s): Part[] => [
    leg(s * 0.33, 0.26, 0.44),
    leg(s * 0.33, -0.285, 1.16),
    box([s * 0.36 - 0.032, 0.67, -0.3], [s * 0.36 + 0.032, 0.705, 0.28], "deskLeg", { kind: "wood", ease: 0.012 }),
    box([s * 0.345 - 0.016, 0.44, 0.22], [s * 0.345 + 0.016, 0.67, 0.26], "deskLeg", { kind: "wood", fine: true }),
  ]),
  box([-0.355, 0.38, -0.31], [0.355, 0.44, 0.285], "deskLeg", wood),
  box([-0.325, 0.44, -0.28], [0.325, SEAT_Y, 0.275], "chair", cloth),
  box([-0.31, 0.56, -0.31], [0.31, 1.1, -0.245], "chair", cloth),
  box([-0.355, 1.1, -0.316], [0.355, 1.17, -0.254], "deskLeg", { kind: "wood", ease: 0.014 }),
];
/** Yours: the plain wooden chair of every college office. Same origin, facing +z. */
export const VISITOR_PARTS: Part[] = [
  ...[-1, 1].flatMap((s): Part[] => [leg(s * 0.205, 0.2, 0.43, 0.04), leg(s * 0.205, -0.21, 0.96, 0.04)]),
  box([-0.235, 0.41, -0.235], [0.235, 0.452, 0.23], "deskLeg", wood),
  box([-0.215, 0.452, -0.2], [0.215, 0.486, 0.215], "chair", cloth),
  box([-0.225, 0.84, -0.236], [0.225, 0.96, -0.2], "deskLeg", { kind: "wood", ease: 0.014 }),
  box([-0.19, 0.62, -0.228], [0.19, 0.71, -0.205], "deskLeg", wood),
  box([-0.19, 0.2, 0.185], [0.19, 0.23, 0.213], "deskLeg", { kind: "wood", fine: true }),
];
/** The door leaf, hinged at its own origin along x: panels on both faces, a lever handle, a sliding bolt, a brass plate. */
const DW = DOOR.x1 - DOOR.x0, DT = DOOR.thick / 2;
export const DOOR_PARTS: Part[] = [
  box([0, 0.012, -DT], [DW, DOOR.h, DT], "deskLeg", { kind: "wood", ease: 0.004 }),
  ...[1, -1].flatMap((s): Part[] => [
    at([DW / 2, 0.56, s * (DT + 0.004)], [DW - 0.3, 0.74, 0.008], "desk", wood),
    at([DW / 2, 1.6, s * (DT + 0.004)], [DW - 0.3, 1.06, 0.008], "desk", wood),
    at([DW - 0.085, 1.05, s * (DT + 0.004)], [0.045, 0.2, 0.008], "metal", { kind: "steel", fine: true }),
    at([DW - 0.15, 1.08, s * (DT + 0.03)], [0.15, 0.02, 0.022], "metal", { kind: "steel", ease: 0.008, fine: true }),
  ]),
  at([DW - 0.2, 1.32, DT + 0.012], [0.34, 0.03, 0.02], "metalDark", { kind: "steel", fine: true }),
  at([DW / 2, 1.72, DT + 0.009], [0.3, 0.075, 0.003], "metal", { kind: "steel", ease: 0.002, fine: true }),
];

/* The discussion's round table, laid out as TableScene lays it out: 127 of its units to the metre, your chair nearest you, the others round from your left. */
const SEATS = [90, 162, 234, 306, 18].map((deg) => (deg * Math.PI) / 180), TABLE_R = 118 / 127, SEAT_R = 190 / 127, TABLE_Y = 0.75;
export const TABLE_PARTS: Part[] = [
  at([0, 0.36, 0], [0.34, 0.72, 0.34], "deskLeg", { ...tube, kind: "wood", fine: true }),
  at([0, TABLE_Y - 0.05, 0], [TABLE_R * 2 - 0.1, 0.03, TABLE_R * 2 - 0.1], "deskLeg", { ...tube, kind: "wood", fine: true }),
  at([0, TABLE_Y - 0.02, 0], [TABLE_R * 2, 0.04, TABLE_R * 2], "desk", { ...tube, kind: "wood" }),
  // a steel tray with the water jug and four tumblers, and a sheet of paper before each chair
  at([0, TABLE_Y + 0.006, 0], [0.44, 0.012, 0.44], "tin", { ...tube, kind: "steel" }),
  at([0.02, TABLE_Y + 0.11, -0.02], [0.14, 0.2, 0.14], "tin", { ...tube, kind: "steel", taper: 0.8 }),
  ...[0.5, 2.1, 3.6, 5.1].map((a) => at([0.02 + Math.cos(a) * 0.15, TABLE_Y + 0.057, -0.02 + Math.sin(a) * 0.15], [0.068, 0.09, 0.068], "tin", { ...tube, kind: "steel", taper: 1.2, fine: true })),
  ...SEATS.map((a) => at([Math.cos(a) * 0.677, TABLE_Y + 0.001, Math.sin(a) * 0.677], [0.236, 0.002, 0.173], "paper", { turn: [0, -(a + Math.PI / 2), 0], ease: 0, fine: true })),
  ...SEATS.flatMap((a) => place(VISITOR_PARTS, [Math.cos(a) * SEAT_R, 0, Math.sin(a) * SEAT_R], Math.atan2(-Math.cos(a), -Math.sin(a)))),
];

/** Where the big things stand, as [x0, z0, x1, z1]: each gets a soft shadow on the floor under it. */
export const FOOTPRINTS: [number, number, number, number][] = [
  [-1.24, -0.52, 1.24, 0.52],
  [L, -2.22, L + 0.5, -0.03],
  [AL.x0, AL.z0, AL.x1, AL.z1],
  [POT[0] - 0.15, POT[2] - 0.15, POT[0] + 0.15, POT[2] + 0.15],
];
export const CHAIR_PRINT: [number, number, number, number] = [-0.33, -0.3, 0.33, 0.28];

/** Where the laptop screen ends up once it has been turned to you: its centre and the way it faces. */
const tilt = ((LAPTOP.open - 90) * Math.PI) / 180;
const reach = 0.035 + LAPTOP.screenH / 2; // from the hinge to the middle of the screen
export const SCREEN_AT: V3 = [LAPTOP.x, DESK_Y + LAPTOP.base + reach * Math.cos(tilt), LAPTOP.z0 + LAPTOP.slide - LAPTOP.d / 2 - reach * Math.sin(tilt)];
export const SCREEN_FACES: V3 = [0, Math.sin(tilt), Math.cos(tilt)];
