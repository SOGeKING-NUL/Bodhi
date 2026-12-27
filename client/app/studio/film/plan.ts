import type { Screen } from "@/components/cabin/scene/aim";
import { FILMED, filmed, lay, sight } from "@/components/cabin/scene/filmPlane";
import { DESK_Y, DOOR, FRONT, LAPTOP, ROOM, SCREEN_AT, WALL_H, type V3 } from "@/components/cabin/scene/set";
import { frameAt, STRETCHES } from "@/components/cabin/scene/timeline";

/* What has to be shot, worked out from the timeline: which moments, and how much of the picture each needs so that every phone and small tablet is covered. */

const { lamp, down, push } = STRETCHES;
/** The film's stretches. In a `still` one only the zoom changes, so its frames are patches laid on plates, the pictures taken at `plates`.
    `step` is how far (px on a phone 390 wide) a thing may move from one frame to the next. Where the camera travels every frame is a whole picture:
    nobody stops there, so all but the last are taken at `sharp` times the sharpness of the rest. */
const shots = () => [
  { id: "model", from: 0, to: lamp[0], plates: [0], step: 7, sharp: 1 },
  { id: "lit", from: lamp[0], to: down[0], plates: [0, resting(lamp[1], down[0])], step: 6, sharp: 1 }, // the lamp comes on: from one plate to the other
  { id: "down", from: down[0], to: down[1], plates: [], step: 28, sharp: 0.7 },
  { id: "seat", from: down[1], to: push[0], plates: [resting(down[1], push[0])], step: 7, sharp: 1 },
  { id: "push", from: push[0], to: push[1], plates: [], step: 10, sharp: 0.7 },
];
export type Rect = [number, number, number, number];

/* Every shape of screen up to 899 wide, standing and on its side. The poster's box and the panel's place are those scene.css gives them there. */
const SIZES = [320, 360, 390, 412, 430, 480, 600, 768, 820, 899].flatMap((width) => (width < 500 ? [1.3, 1.5, 1.78, 2, 2.17, 2.35] : [0.42, 0.5, 0.7, 1, 1.34, 1.6]).map((tall): Screen => {
  const height = Math.round(width * tall);
  const h = Math.max(220, height - 314), side = height <= 500; // (the address bar makes the poster a little smaller than this: then less is seen, not more)
  return { width, height, box: side ? { x: 0.48 * width, y: 60, w: 0.52 * width, h: height - 72 } : { x: width / 2 - 0.59 * h, y: 64, w: 1.18 * h, h }, land: { cx: width / 2, cy: 84 + (width - 32) * 0.3125, w: width - 32 }, phone: true };
}));

/** The part of the film's plane that some screen shows while the picture taken at `at` is up, from p = a to b, and that has some of the room in it. */
function seen(at: number, a: number, b: number): Rect {
  const out: Rect = [9, 9, -9, -9], cam = filmed(at);
  for (let i = 0; i <= 24; i++) for (const s of SIZES) {
    const { k, left, top } = lay(a + ((b - a) * i) / 24, at, s);
    out[0] = Math.min(out[0], -left / k); out[1] = Math.min(out[1], -top / k);
    out[2] = Math.max(out[2], (s.width - left) / k); out[3] = Math.max(out[3], (s.height - top) / k);
  }
  // the model stands clear of the edges; from the seat the room is all round
  if (at < down[0]) {
    const all = [-ROOM - 0.25, ROOM].flatMap((x) => [-0.25, WALL_H].flatMap((y) => [-ROOM - 0.25, FRONT].map((z) => sight(cam, [x, y, z])))), xs = all.map((c) => c[0]), ys = all.map((c) => c[1]);
    return [Math.max(out[0], Math.min(...xs) - 0.002), Math.max(out[1], Math.min(...ys) - 0.002), Math.min(out[2], Math.max(...xs) + 0.002), Math.min(out[3], Math.max(...ys) + 0.002)];
  }
  return out;
}

/** The things that move, as points, and how strongly the lamp and the laptop's screen glow (in px, as if a change of light were a movement).
    The door swings fast and is looked past, so its movement counts for half. */
function marks(p: number): { at: V3[]; glow: number[] } {
  const f = frameAt(p), { x, y, z } = f.priya, lid = LAPTOP.d, c = Math.cos(f.laptopTurn), s = Math.sin(f.laptopTurn);
  const put = ([px, py, pz]: V3): V3 => [LAPTOP.x + px * c + pz * s, DESK_Y + py, f.laptopZ - px * s + pz * c];
  const up = -LAPTOP.d / 2 + lid * Math.cos(f.lid), high = LAPTOP.base + lid * Math.sin(f.lid);
  return {
    at: [
      [x, y, z], [x, y + (f.priya.seated ? 0.9 : 1.45), z],
      [DOOR.x0 + 0.5 * (DOOR.x1 - DOOR.x0) * Math.cos(f.door), DOOR.h, DOOR.z - 0.5 * (DOOR.x1 - DOOR.x0) * Math.sin(f.door)],
      put([-LAPTOP.w / 2, high, up]), put([LAPTOP.w / 2, high, up]), put([LAPTOP.w / 2, 0, LAPTOP.d / 2]),
      [0, 1, f.herChair], [f.yourChair.x, 1, f.yourChair.z], [-1.2, DESK_Y, 0.5], [1.2, DESK_Y, -0.5], [-ROOM, 1.2, -ROOM], SCREEN_AT,
    ],
    glow: [f.lamp * 40, f.screen * 30],
  };
}
/** How far the picture changes from the frame at a to the frame at b, both laid on the screen of a 390 px phone at b. */
function change(a: number, b: number) {
  const on = (at: number, p: V3, x = lay(b, at, FILMED), [u, v, z] = sight(filmed(at), p)) => (z > 0.3 ? [x.left + x.k * u, x.top + x.k * v] : null);
  const was = marks(a), now = marks(b);
  const moved = was.at.map((p, i) => { const s = on(a, p), t = on(b, now.at[i]); return s && t && t[0] > -40 && t[0] < 430 && t[1] > -40 && t[1] < 884 ? Math.hypot(s[0] - t[0], s[1] - t[1]) : 0; });
  return Math.max(...moved, ...was.glow.map((g, i) => Math.abs(g - now.glow[i])));
}

const moments = (from: number, to: number) => Array.from({ length: Math.round((to - from) * 1000) + 1 }, (_, i) => Math.round((from + i / 1000) * 1000) / 1000);
/** The first moment from `from` on at which nothing moves. */
const resting = (from: number, to: number) => moments(from, to - 0.002).find((p) => change(p, p + 0.002) === 0) ?? from;
/** The middle of the time she speaks between two moments. */
function talking(from: number, to: number) {
  const all = moments(from, to).filter((p) => frameAt(p).speaking === 1);
  return all[all.length >> 1];
}

export interface Take {
  shot: string;
  /** A plate lies under the frames of its stretch; a head is laid over them while she speaks, or when she blinks. */
  kind: "plate" | "frame" | "head";
  p: number;
  /** What has to be in the picture, on the film's plane. */
  rect: Rect;
  /** Px for a tangent of 1 on a screen 390 wide, at its largest while this picture is up (less where it need not be so sharp). */
  k: number;
  /** Seconds on fiber's clock: 0, but for a head. */
  t: number;
  nod?: number;
  face?: Face;
  /** The door stands open and she is all that moves: the packer finds the empty room behind her from these. */
  ajar?: boolean;
}
type Face = "calm" | "speak" | "blink";

/** The moment of fiber's clock at which Cabin.tsx holds her head as wanted: see its useFrame (the nod, `talking`, the blink). */
function clockFor(nod: number, face: Face) {
  let best = 0, off = 9;
  for (let t = 0; t < 400; t += 0.004) {
    const is = Math.sin(t * 11) + Math.sin(t * 17.3) > 0.3 ? "speak" : t % 4.6 > 4.48 ? "blink" : "calm", d = Math.abs(0.04 * Math.sin(t * 5) - nod);
    if (is === face && d < off) { off = d; best = t; }
  }
  return best;
}
/** How far her head goes from the middle of its nod, in radians. */
const NODS = [-0.04, -0.02, 0, 0.02, 0.04];

/** Every picture of the film. */
export function plan(): Take[] {
  const wide = Math.max(...moments(0, lamp[0]).map((p) => Math.abs(frameAt(p).door)));
  const ajar = (p: number) => Math.abs(frameAt(p).door) > wide * 0.98 && frameAt(p).herChair === frameAt(0).herChair;
  return shots().flatMap(({ id, from, to, plates, step, sharp }): Take[] => {
    const ps: number[] = [from], last = id === "push", end = last ? to : to - 0.0005;
    for (let p = from; p < end; p += 0.0005) if (change(ps[ps.length - 1], p + 0.0005) > step) ps.push(Math.round((p + 0.0005) * 1e4) / 1e4);
    const list = [...new Set([...ps, ...(last || plates.length ? [Math.round(end * 1e4) / 1e4] : [])])].sort((a, b) => a - b);
    const zoom = (a: number, b: number, at: number) => Math.max(...Array.from({ length: 9 }, (_, i) => lay(a + ((b - a) * i) / 8, at, FILMED).k));
    if (plates.length) {
      const all = { shot: id, rect: seen(from, from, to), k: zoom(from, to, from), t: 0 };
      const said = talking(from, to), rest = plates[plates.length - 1]; // where she speaks, and where she only sits
      const heads = said ? [
        ...NODS.flatMap((nod) => (["calm", "speak"] as const).map((face) => ({ p: said, nod, face, t: clockFor(nod, face) }))),
        ...[said, rest].map((p) => ({ p, nod: 0, face: "blink" as const, t: clockFor(0, "blink") })),
      ] : [];
      return [...plates.map((p) => ({ ...all, kind: "plate" as const, p })), ...list.map((p) => ({ ...all, kind: "frame" as const, p, ajar: ajar(p) })), ...heads.map((h) => ({ ...all, kind: "head" as const, ...h }))];
    }
    return list.map((p, i) => {
      const a = i ? (list[i - 1] + p) / 2 : from, b = i < list.length - 1 ? (list[i + 1] + p) / 2 : last ? 0.99 : to;
      return { shot: id, kind: "frame", p, rect: seen(p, a, b), k: zoom(a, b, p) * (last && p === end ? 1 : sharp), t: 0 };
    });
  });
}
