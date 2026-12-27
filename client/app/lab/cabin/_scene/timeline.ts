import { HER_CHAIR_Z, LAPTOP, SEAT_Y, YOUR_CHAIR_Z, type V3 } from "./set";

/* The opening scene as a pure function of scroll progress p (0 to 1). No clock and no state,
   so scrolling back plays it in reverse. Only small idle motions (twinkle, bob) run on a clock.
   It is one shot: the camera is always on its way somewhere, each move begins while the one before it is ending,
   and things with weight (a door, a chair, her) start slowly, arrive a little late and settle. */

const RAD = Math.PI / 180;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
/** 0 before a, 1 after b, linear between. */
export const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const ease = (t: number) => t * t * (3 - 2 * t);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** For the camera: no jolt in its speed, nor in how its speed changes, at either end. */
const glide = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
/** A thing that is pushed and then coasts: away gently, most of the way early, a long soft arrival. */
const coast = (t: number) => 1 - (1 - ease(t)) ** 3;
/** A thing on a hinge or a swivel: from rest, a little past where it is going (about 1.5%), and back. Exactly 1 at the end. */
function swing(t: number) {
  const z = 0.8, w = 9, wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t)) * (1 - t ** 4);
}

/** Where the picture changes by more than a zoom. The phones' film (filmPlane.ts) is shot from these: outside `down` and `push` the camera
    of `pos` and `look` stands still, and the light changes only in `lamp`. frameAt uses the same numbers. */
export const STRETCHES = { lamp: [0.355, 0.395], down: [0.515, 0.665], push: [0.815, 0.925] } as const;

/** When each block of words is on stage: there as the camera settles on what they are about, gone before it leaves. They come and go over `FADE` of p at either end. */
export const WORDS = {
  intro: [-1, 0.1],
  someone: [0.14, 0.35],
  hi: [0.445, 0.505],
  aloud: [0.65, 0.7], // not before the camera has come to rest: until then the certificates on the wall are still passing under these words
  editor: [0.72, 0.8],
  mock: [0.93, 2],
} as const;
export type WordId = keyof typeof WORDS;
const FADE = 0.025;
/** 0 to 1: how far a block is on stage. It arrives quickly and settles; it leaves slowly at first. */
export function shown(p: number, id: WordId) {
  const k = Math.min(seg(p, WORDS[id][0], WORDS[id][0] + FADE), 1 - seg(p, WORDS[id][1], WORDS[id][1] + FADE));
  return k * (2 - k);
}

/* Priya's walk on the floor, [x, z]: in at the door, round the desk, up beside her chair. */
const PATH = [[1.8, -4.7], [1.8, -3.0], [1.68, -2.4], [1.3, -1.95], [0.88, -1.68]] as const;
const CHAIR_OUT = -1.66; // her chair, pulled back
const WALK = [0.13, 0.315] as const;
const STEPS = 7;
/* She starts from rest, walks at one pace and slows down before the chair: RAMP and BRAKE are the parts of the walk spent getting up to pace and losing it. */
const RAMP = 0.2, BRAKE = 0.4, PACE = 1 / (1 - RAMP / 2 - BRAKE / 2);
/** 0 below zero and d above it, rounded where the two meet. */
const past = (d: number) => (d < -0.3 ? 0 : d > 0.3 ? d : (d + 0.3) ** 2 / 1.2);
const gone = (w: number) => (w < RAMP ? (PACE * w * w) / (2 * RAMP) : w > 1 - BRAKE ? 1 - (PACE * (1 - w) ** 2) / (2 * BRAKE) : PACE * (w - RAMP / 2));

/** A point on the walk, u from 0 to 1 (Catmull-Rom through PATH). */
function along(u: number): [number, number] {
  const s = clamp(u) * (PATH.length - 1);
  const i = Math.min(Math.floor(s), PATH.length - 2);
  const t = s - i;
  const [a, b, c, d] = [PATH[Math.max(i - 1, 0)], PATH[i], PATH[i + 1], PATH[Math.min(i + 2, PATH.length - 1)]];
  const at = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
  return [at(0), at(1)];
}
function heading(at: number) {
  const u = Math.min(at, 0.98); // past the end of the path there is no direction to read
  const [x0, z0] = along(u - 0.02), [x1, z1] = along(u + 0.02);
  return Math.atan2(x1 - x0, z1 - z0);
}

export interface Frame {
  /** Where the camera stands and what it looks at. How large the picture is depends on the page, so Stage.tsx works that out. */
  pos: V3;
  look: V3;
  /** The camera's slow drift, which keeps it from ever quite standing still: `az` is an angle (radians) about the upright through `look`,
      `y` a height (m), `r` a part of its distance from `look` (-0.03: 3% nearer). The live scene adds it (drifted()); the phones' film leaves it out. */
  drift: { az: number; y: number; r: number };
  /** 0 to 1: from the model view down to your seat. */
  down: number;
  /** 0 to 1: how far the model view has closed in on `focus`. A phone closes in as the door opens and then follows her. */
  near: { wide: number; phone: number };
  focus: V3;
  /** 0 to 1: how far the camera has gone from your seat into the laptop screen. */
  push: number;
  door: number;
  /** `seated`: which of her two figures is on stage. She walks in standing and the change is hidden in the turn into her chair. */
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
/* The drift. Over the opening the camera goes a little way round the model, towards the side it will come down on, sinks and comes nearer;
   at your seat it creeps towards the desk until the push takes over. Nothing sideways at the seat: the back wall only just fills the picture. */
const ORBIT = 11 * RAD, SINK = 0.8, CLOSER = 0.03, CREEP = 0.045;

export function frameAt(p: number): Frame {
  // camera: down and round from the model view to your seat. It turns first and comes down after, and takes the last of the way slowly.
  const t = glide(1 - (1 - seg(p, STRETCHES.down[0], STRETCHES.down[1])) ** 1.25);
  const round = t ** 0.8;
  const az = mix(A.az, B.az, round);
  const r = A.r * (B.r / A.r) ** t;
  const opening = p / STRETCHES.down[0];

  // Priya: a walk that glides, a turn into her chair, down onto it with her weight, and the chair rolls in
  const walk = seg(p, WALK[0], WALK[1]);
  const u = gone(walk);
  const pace = ease(seg(walk, 0, RAMP)) * (1 - ease(seg(walk, 1 - BRAKE, 1))); // 1 at full pace, 0 at rest
  const step = Math.PI * STEPS * u;
  const sit = seg(p, 0.3, 0.36);
  const land = seg(p, 0.36, 0.392);
  const herChair = mix(mix(HER_CHAIR_Z, CHAIR_OUT, ease(seg(p, 0.262, 0.302))), HER_CHAIR_Z, glide(seg(p, 0.362, 0.398)));
  const [wx, wz] = along(u);
  // The seated figure's hem hangs a seat's height below her, so at the change her hem and her head stay where they were.
  const sitting = sit > 0.45;
  const into = glide(sit);
  const priya = {
    x: mix(wx, 0, into),
    // a small wave with each step; then up a little as she turns, and down onto the seat faster than she rose
    y: Math.sin(step) ** 2 * 0.022 * pace + (sitting ? SEAT_Y : 0) + Math.sin(Math.PI * sit ** 1.3) * 0.13,
    z: sit > 0 ? mix(wz, herChair, into) : wz,
    yaw: mix(heading(u) + 0.05 * Math.cos(step) * pace, 0, ease(sit)),
    // her weight goes from one foot to the other, and she leans into the bend
    lean: (0.035 * Math.sin(step) + Math.max(-0.2, Math.min(0.2, (heading(u + 0.05) - heading(u - 0.05)) * 0.5))) * pace,
    // forward as she walks, back as she slows, forward again as she sits down, and back into the chair
    tip: 0.06 * pace - 0.035 * Math.sin(Math.PI * seg(walk, 1 - BRAKE, 1)) ** 2 + 0.1 * Math.sin(Math.PI * sit) ** 2 - 0.04 * Math.sin(Math.PI * land) ** 2 * (1 - land),
    squash: 1 - 0.06 * Math.sin(Math.PI * land ** 0.6) * (1 - land),
    seated: sitting,
  };

  const turn = seg(p, 0.7, 0.795);
  const seated = ease(seg(p, 0.26, 0.37));
  const aside = seg(p, 0.535, 0.615);
  return {
    pos: [Math.sin(az) * r, mix(A.y, B.y, t), Math.cos(az) * r],
    look: [0, mix(A.look, B.look, t), 0],
    drift: { az: -ORBIT * opening * (1 - round), y: -SINK * opening * (1 - t), r: -CLOSER * opening * (1 - t) - CREEP * glide(seg(p, 0.6, 0.87)) },
    down: t,
    near: { wide: glide(seg(p, 0.375, 0.47)), phone: ease(seg(p, 0.06, 0.14)) },
    focus: [mix(wx, 0, seated), mix(0.75, 1, seated), mix(-3 + past(wz + 3), -0.25, seated)],
    push: glide(seg(p, STRETCHES.push[0], STRETCHES.push[1])),
    // the latch gives and the door comes a hand's width, then it swings; it is shut behind her once she is clear of it, slowly at the last
    door: -100 * RAD * (0.04 * ease(seg(p, 0.1, 0.125)) + 0.96 * swing(seg(p, 0.118, 0.19)) - coast(seg(p, 0.225, 0.325))),
    priya,
    herChair,
    yourChair: { x: mix(0.12, 2.25, coast(aside)), z: YOUR_CHAIR_Z + 0.2 * coast(aside), turn: Math.PI + mix(0.2, 0.3 * Math.PI, swing(aside)) }, // left a little askew, as chairs are
    lamp: 1 - (1 - seg(p, STRETCHES.lamp[0], STRETCHES.lamp[1])) ** 3, // on at once, then it warms up
    lid: LAPTOP.open * RAD * coast(seg(p, 0.415, 0.495)),
    screen: seg(p, 0.46, 0.52),
    laptopTurn: Math.PI * (1 - swing(turn)),
    laptopZ: LAPTOP.z0 + LAPTOP.slide * coast(turn),
    speaking: Math.max(seg(p, 0.45, 0.47) * (1 - seg(p, 0.515, 0.535)), seg(p, 0.725, 0.745) * (1 - seg(p, 0.8, 0.82))),
  };
}

/** Where the camera stands with its drift added. */
export function drifted({ pos, look, drift }: Frame): V3 {
  const x = pos[0] - look[0], z = pos[2] - look[2], c = Math.cos(drift.az), s = Math.sin(drift.az), k = 1 + drift.r;
  return [look[0] + (x * c + z * s) * k, pos[1] + drift.y, look[2] + (z * c - x * s) * k];
}
