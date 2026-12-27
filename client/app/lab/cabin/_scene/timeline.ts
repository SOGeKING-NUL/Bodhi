import { HER_CHAIR_Z, LAPTOP, SEAT_Y, YOUR_CHAIR_Z, type V3 } from "./set";

/* The opening scene as a pure function of scroll progress p (0 to 1). No clock and no state,
   so scrolling back plays it in reverse. Only small idle motions (twinkle, bob) run on a clock. */

const RAD = Math.PI / 180;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
/** 0 before a, 1 after b, linear between. */
export const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const ease = (t: number) => t * t * (3 - 2 * t);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** When each block of words is on stage. They fade over 0.02 of p at either end. */
export const WORDS = {
  intro: [-1, 0.1],
  someone: [0.14, 0.38],
  hi: [0.44, 0.54],
  aloud: [0.61, 0.69],
  editor: [0.71, 0.81],
  mock: [0.93, 2],
} as const;
export type WordId = keyof typeof WORDS;
export const shown = (p: number, id: WordId) => Math.min(seg(p, WORDS[id][0], WORDS[id][0] + 0.02), 1 - seg(p, WORDS[id][1], WORDS[id][1] + 0.02));
/** How much further the scroll has to go before a block shows, or has gone since it did. Below 0 while it shows. */
export const away = (p: number, id: WordId) => Math.max(WORDS[id][0] - p, p - WORDS[id][1] - 0.02);
/* A block comes on in three steps, each in a frame of its own, because all of it in one frame is too much for a weak laptop. At `WINGS` of the scroll before it
   shows it is laid over the picture and painted, too faint to be seen; at `CUE` its words start to arrive; then it fades in. It leaves the same way.
   The two are chosen so that no block takes its place in the wings just as another leaves them. */
export const WINGS = 0.016, CUE = 0.006;

/* Priya's walk on the floor, [x, z]: in at the door, round the desk, up beside her chair. */
const PATH = [[1.8, -4.7], [1.8, -3.0], [1.68, -2.4], [1.3, -1.95], [0.88, -1.68]] as const;
const CHAIR_OUT = -1.66; // her chair, pulled back
const HOPS = 8;

/** A point on the walk, u from 0 to 1 (Catmull-Rom through PATH). */
function along(u: number): [number, number] {
  const s = clamp(u) * (PATH.length - 1);
  const i = Math.min(Math.floor(s), PATH.length - 2);
  const t = s - i;
  const [a, b, c, d] = [PATH[Math.max(i - 1, 0)], PATH[i], PATH[i + 1], PATH[Math.min(i + 2, PATH.length - 1)]];
  const at = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
  return [at(0), at(1)];
}
function heading(u: number) {
  const [x0, z0] = along(u - 0.02), [x1, z1] = along(u + 0.02);
  return Math.atan2(x1 - x0, z1 - z0);
}

export interface Frame {
  /** Where the camera stands and what it looks at. How large the picture is depends on the page, so Stage.tsx works that out. */
  pos: V3;
  look: V3;
  /** 0 to 1: from the model view down to your seat. */
  down: number;
  /** 0 to 1: how far the model view has closed in on `focus`. A phone closes in as the door opens and then follows her. */
  near: { wide: number; phone: number };
  focus: V3;
  /** 0 to 1: how far the camera has gone from your seat into the laptop screen. */
  push: number;
  door: number;
  /** `seated`: which of her two figures is on stage. She is picked up standing and set down sitting. */
  priya: { x: number; y: number; z: number; yaw: number; lean: number; tip: number; squash: number; seated: boolean };
  herChair: number;
  /** Your chair rolls aside as the camera takes its place. */
  yourChair: { x: number; z: number; turn: number };
  lamp: number;
  lid: number;
  screen: number;
  laptopTurn: number;
  laptopZ: number;
  /** 0 to 1: how much she nods and talks. The nod itself runs on the clock. */
  speaking: number;
}

/* Shot A keeps the brief's direction, from 1.4 times as far, so it reads as a model. Shot B is your seat. */
const FAR = 1.4;
const A = { az: 45 * RAD, r: Math.hypot(9.5, 9.5) * FAR, y: 1.3 + 6.2 * FAR, look: 1.3 } as const;
const B = { az: 0, r: 3.6, y: 1.62, look: 1.33 } as const;

export function frameAt(p: number): Frame {
  // camera: down and round from the model view to your seat, on an arc about the desk
  const t = ease(seg(p, 0.55, 0.62));
  const az = mix(A.az, B.az, t);
  const r = A.r * (B.r / A.r) ** t;

  // Priya: walk, hop up, fold into her seat on the way over the chair, land, ride it in
  const walk = seg(p, 0.14, 0.3);
  const u = ease(walk) * 0.5 + walk * 0.5;
  const sit = seg(p, 0.31, 0.35);
  const land = seg(p, 0.35, 0.378);
  const chairIn = ease(seg(p, 0.355, 0.385));
  const herChair = mix(mix(HER_CHAIR_Z, CHAIR_OUT, ease(seg(p, 0.28, 0.31))), HER_CHAIR_Z, chairIn);
  const [wx, wz] = along(u);
  const moving = walk > 0 && walk < 1 ? 1 : 0;
  // The seated figure's hem hangs a seat's height below her, so at the change her hem and her head stay where they were.
  const sitting = sit > 0.4;
  const priya = {
    x: mix(wx, 0, ease(sit)),
    y: Math.abs(Math.sin(u * Math.PI * HOPS)) * 0.06 * moving + (sitting ? SEAT_Y : 0) + Math.sin(Math.PI * sit) * 0.3,
    z: sit > 0 ? mix(wz, herChair, ease(sit)) : wz,
    yaw: mix(heading(u), 0, ease(sit)),
    lean: Math.max(-0.2, Math.min(0.2, (heading(u + 0.05) - heading(u - 0.05)) * 0.5)) * Math.sin(Math.PI * walk),
    tip: 0.07 * Math.sin(Math.PI * walk),
    squash: 1 - 0.06 * Math.sin(Math.PI * land) * (1 - land * 0.5),
    seated: sitting,
  };

  const turn = ease(seg(p, 0.69, 0.79));
  const seated = ease(seg(p, 0.26, 0.37));
  const aside = ease(seg(p, 0.545, 0.6));
  return {
    pos: [Math.sin(az) * r, mix(A.y, B.y, t), Math.cos(az) * r],
    look: [0, mix(A.look, B.look, t), 0],
    down: t,
    near: { wide: ease(seg(p, 0.385, 0.46)), phone: ease(seg(p, 0.06, 0.14)) },
    focus: [mix(wx, 0, seated), mix(0.75, 1, seated), mix(Math.max(wz, -3), -0.25, seated)],
    push: ease(seg(p, 0.82, 0.92)),
    door: -100 * RAD * (ease(seg(p, 0.1, 0.16)) - ease(seg(p, 0.3, 0.38))),
    priya,
    herChair,
    yourChair: { x: mix(0.12, 2.25, aside), z: YOUR_CHAIR_Z + 0.2 * aside, turn: Math.PI + mix(0.2, 0.3 * Math.PI, aside) }, // left a little askew, as chairs are
    lamp: ease(seg(p, 0.36, 0.4)),
    lid: LAPTOP.open * RAD * ease(seg(p, 0.42, 0.5)),
    screen: seg(p, 0.46, 0.52),
    laptopTurn: Math.PI * (1 - turn),
    laptopZ: LAPTOP.z0 + LAPTOP.slide * turn,
    speaking: Math.max(seg(p, 0.44, 0.46) * (1 - seg(p, 0.53, 0.55)), seg(p, 0.71, 0.73) * (1 - seg(p, 0.79, 0.81))),
  };
}
