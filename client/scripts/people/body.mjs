// One body kit for the whole cast, in two builds: a woman's and a man's. They differ in the bones, not in a scale:
// she has narrower, sloping shoulders, a waist, a bust and hips, slimmer arms and smaller hands, and stands with her
// weight on one hip and her elbows in; he has broad square shoulders, a straight trunk and a planted stance.
// On that go arms with hands and, for everyone not in a saree (see saree.mjs), legs, shoes and a top: a shirt, a hoodie,
// a kurta or a kurti, with what that person carries.
// Metres, y up. A figure faces +z, so its left is +x. Standing, the floor is y = 0; seated, the chair seat is (the
// floor is then y = -0.48). The torso is sculpted once, in standing coordinates, and both poses reuse it.

import { box, capsule, carve, ellipsoid, len, noise, roundCone, smax, smin, smooth, sphere, torus } from "./sdf.mjs";
import { HEAD_AT } from "./head.mjs";

const { abs, atan2, cos, exp, sin, min, max } = Math;

// ---------- anatomy, shared with saree.mjs ----------

/** The two builds. `drop` lowers the shoulder joint (a slope, and a longer neck); `out` is how far the elbows stand from the body. */
export const WOMAN = { she: true, shoulder: 0.158, drop: 0.024, cap: 0.049, ribs: 0.124, waist: 0.097, hips: 0.16, belly: 0, neck: 0.045, limb: 0.83, hand: 0.87, out: 0.55 };
export const MAN = { she: false, shoulder: 0.214, drop: 0, cap: 0.063, ribs: 0.166, waist: 0.148, hips: 0.15, belly: 0, neck: 0.071, limb: 1.08, hand: 1.04, out: 1 };
/** The same woman under one of the softer heads (see "her head" in head.mjs): her neck is slim at mid-height, leans a little forward and widens
    into her shoulders in one slope, where the other is a post set on them. */
export const SOFTER = { ...WOMAN, soft: true };
export const shoulderOf = (b) => [b.shoulder, 1.052 - b.drop, -0.012];

export function core(x, y, z, b) {
  let d;
  if (b.she) {
    // a waist, with the ribs above it and the hips below, and two soft forms for the bust
    d = smin(roundCone(x, y, z / 0.76, 0, 0.9, 0, 0, 1.0, 0, b.waist, b.ribs) * 0.76, roundCone(x, y, z / 0.82, 0, 0.9, 0, 0, 0.775, 0, b.waist, b.hips) * 0.82, 0.03);
    d = smin(d, ellipsoid(abs(x) - 0.052, y - 0.99, z - 0.062, 0.056, 0.054, 0.05), 0.035);
  } else d = roundCone(x, y, z / 0.78, 0, 0.8, 0, 0, 0.985, 0, b.waist, b.ribs) * 0.78; // a straight trunk, widest at the ribs
  if (b.belly) d = smin(d, ellipsoid(x, y - 0.87, z - 0.04, 0.135, 0.11, 0.08 + 0.06 * b.belly), 0.06);
  const s = shoulderOf(b);
  d = smin(d, roundCone(abs(x), y, z, 0.02, 1.108 - 0.5 * b.drop, -0.012, s[0], s[1], s[2], 0.058 - 0.4 * b.drop, b.cap), 0.05);
  if (b.soft) return smin(d, roundCone(x, y, z, 0, 1.07, -0.014, 0, 1.2, 0, b.neck - 0.002, b.neck - 0.0055), 0.06);
  return smin(d, roundCone(x, y, z, 0, 1.06, -0.008, 0, 1.2, 0.004, b.neck + 0.004, b.neck - 0.004), 0.035); // neck
}
export const upper = (x, y, z, s, e, k = 1) => roundCone(x, y, z, s[0], s[1], s[2], e[0], e[1], e[2], 0.06 * k, 0.047 * k);
export const fore = (x, y, z, e, w, k = 1) => roundCone(x, y, z, e[0], e[1], e[2], w[0], w[1], w[2], 0.047 * k, 0.036 * k);

/** She stands with her weight on her left leg: the hips swing out to that side and the shoulders tip the other way. Returns where a point came from. */
export function sway(x, y) {
  const sx = x - 0.026 * exp(-(((y - 0.74) / 0.27) ** 2));
  return [sx, y + 0.045 * sx * smooth(0.86, 1.02, y) * smooth(1.2, 1.1, y)];
}

/** How far along a limb a point is, from a (0) to b (1), measured along the limb. */
export function along(x, y, z, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  return ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz);
}
/** How far past the end of a sleeve a point is, in metres, when the sleeve stops `at` of the way along the limb. */
export const sleeveEnd = (x, y, z, s, e, at) => (along(x, y, z, s, e) - at) * len(e[0] - s[0], e[1] - s[1], e[2] - s[2]);

/** A mitten hand with a thumb. Wrist at the origin, fingers along -y, palm facing +x, thumb towards +z. */
export function hand(x, y, z) {
  let d = ellipsoid(x, y + 0.04, z, 0.02, 0.046, 0.036);
  d = smin(d, ellipsoid(x - 0.007, y + 0.088, z - 0.003, 0.017, 0.036, 0.031), 0.02);
  return smin(d, roundCone(x, y, z, 0.004, -0.03, 0.03, 0.013, -0.074, 0.05, 0.015, 0.0115), 0.012);
}
/** For the painter: where the lines between the fingers go. Across the four fingers (0 to 1), and 1 only on the fingers. */
const fingers = ([, hy, hz]) => [0, (hz + 0.034) / 0.066, smooth(-0.062, -0.078, hy) * smooth(-0.128, -0.118, hy)];

/** Seated, the torso sits lower and further forward, and leans in about the hips. */
const SEAT = { drop: 0.45, fwd: 0.1, lean: 0.11, hip: 0.62 };
const C = cos(SEAT.lean), S = sin(SEAT.lean);
export const toTorso = (x, y, z) => { const ry = y + SEAT.drop - SEAT.hip, rz = z - SEAT.fwd; return [x, SEAT.hip + C * ry + S * rz, C * rz - S * ry]; };
export const fromTorso = ([x, y, z]) => [x, SEAT.hip - SEAT.drop + C * (y - SEAT.hip) - S * z, SEAT.fwd + S * (y - SEAT.hip) + C * z];

/* How an arm is held. Each is written for the left arm (+x) as [elbow, wrist] from the shoulder joint s and the build b,
   and a frame that takes a point to the hand's own space, or nothing where the hand is out of sight. The right arm is the mirror. */
export const ARMS = {
  /** Hanging at the side, palm in. */
  side: { at: (s, b) => [[s[0] + 0.079 * b.out, s[1] - 0.212, -0.008], [s[0] + 0.073 * b.out, s[1] - 0.397, 0.045]], hand: (x, y, z, w) => [-(x - w[0]), y - w[1] + 0.012, z - w[2]] },
  /** Forearm across the body, holding something to the chest. */
  hold: { at: (s, b) => [[s[0] + 0.067 * b.out, s[1] - 0.202, 0.02], [s[0] - 0.08, s[1] - 0.24, 0.182 - 0.02 * (1 - b.out)]], hand: (x, y, z, w) => [-(z - w[2]) + 0.006, x - w[0] + 0.012, y - w[1] - 0.004] },
  /** Hand in a trouser pocket. */
  pocket: { at: (s) => [[s[0] + 0.088, s[1] - 0.192, -0.045], [0.152, 0.722, 0.04]] },
  /** Both hands in the pouch of a hoodie. */
  pouch: { at: (s) => [[s[0] + 0.078, s[1] - 0.18, -0.005], [0.085, 0.836, 0.112]] },
  /** Hands clasped behind the back. */
  back: { at: (s) => [[s[0] + 0.07, s[1] - 0.192, -0.075], [0.055, 0.79, -0.152]] },
  /** Hand up on the strap of a backpack. */
  strap: { at: (s, b) => [[s[0] + 0.062 * b.out, s[1] - 0.162, 0.055], [b.she ? 0.108 : 0.132, s[1] - 0.052, b.she ? 0.128 : 0.142]], hand: (x, y, z, w) => [-(z - w[2]) + 0.012, -(y - w[1]) - 0.02, x - w[0]] },
  /** Seated: forearms on the desk, one hand laid over the other. Her elbows are in; his are out. */
  desk: { seated: true, at: (s, b) => [[b.she ? 0.212 : 0.272, 0.515, 0.35], [0.034, 0.512, 0.465]], hand: (x, y, z, w) => [-(y - w[1]), -(-0.26 * (x - w[0]) + 0.966 * (z - w[2])), 0.966 * (x - w[0]) + 0.26 * (z - w[2])] },
  /** Seated: hands on the knees. */
  lap: { seated: true, at: (s, b) => [[s[0] + 0.07 * b.out, 0.4, 0.2], [b.she ? 0.112 : 0.145, 0.212, 0.325]], hand: (x, y, z, w) => [-(y - w[1]) - 0.3 * (z - w[2]), -(-0.1 * (x - w[0]) + 0.95 * (z - w[2])) + 0.3 * (y - w[1]), 0.995 * (x - w[0]) + 0.1 * (z - w[2])] },
};

/** Both arms of a figure: their bones, and for any point the upper arms, the forearms, the hands and the painter's finger lines. */
export function armsOf(build, [left, right]) {
  const S0 = shoulderOf(build), k = build.limb, hs = build.hand;
  const one = (how, side) => {
    const [e, w0] = ARMS[how].at(S0, build), s = ARMS[how].seated ? fromTorso(S0) : S0;
    const w = how === "desk" && side < 0 ? [w0[0], w0[1] + 0.021 * hs, w0[2]] : w0; // the right hand lies on the left
    return { s, e, w, frame: ARMS[how].hand, side };
  };
  const arms = [one(left, 1), one(right, -1)];
  const handAt = (a, x, y, z) => { const h = a.frame(a.side * x, y, z, a.w); h[0] /= hs; h[1] /= hs; h[2] /= hs; return h; };
  return {
    bones: arms,
    /** out = [upper arms, forearms, hands]; each arm is measured in its own mirror */
    at(x, y, z, out) {
      out[0] = out[1] = out[2] = 1;
      for (const a of arms) {
        const px = a.side * x;
        out[0] = min(out[0], upper(px, y, z, a.s, a.e, k));
        out[1] = min(out[1], fore(px, y, z, a.e, a.w, k));
        if (a.frame) { const h = handAt(a, x, y, z); out[2] = smin(out[2], hand(h[0], h[1], h[2]) * hs, 0.012); }
      }
      return out;
    },
    /** The upper arm (or the forearm) of one side only, for sleeves. */
    limb: (x, y, z, i, lower) => { const a = arms[i], px = a.side * x; return lower ? fore(px, y, z, a.e, a.w, k) : upper(px, y, z, a.s, a.e, k); },
    /** Bangles on a wrist: a band of them, a little proud of the forearm. */
    bangles(x, y, z, i) {
      const a = arms[i], px = a.side * x, l = len(a.w[0] - a.e[0], a.w[1] - a.e[1], a.w[2] - a.e[2]);
      return max(abs(fore(px, y, z, a.e, a.w, k) - 0.004) - 0.0045, abs(along(px, y, z, a.e, a.w) - 0.86) * l - 0.013);
    },
    lines(x, y, z) {
      let best = [0, 0, 0], near = 0.012;
      for (const a of arms) if (a.frame) { const h = handAt(a, x, y, z), d = hand(h[0], h[1], h[2]) * hs; if (d < near) { near = d; best = fingers(h); } }
      return best;
    },
  };
}

/** For the painter, on skin: [where a thin chain lies (a half on it, less above, more below), across the fingers, 1 on the fingers and a half where a chain may be].
    `chain` is the height of its lowest point on the chest, or nothing for nobody's chain. */
export function skinPaint(arms, chain, x, y, z, tx, ty, tz) {
  const f = arms.lines(x, y, z);
  if (!chain || f[2] > 0.01 || ty < 1.03 || ty > 1.17 || tz < -0.02) return [1, f[1], f[2]];
  return [0.5 + (ty - chain - 0.44 * abs(tx)) / 0.07, 0, 0.5];
}

// ---------- legs, shoes, and the tops ----------

/** Thigh, knee and ankle radii; then how far apart the hips, knees and ankles are, and how wide the seat is. */
const LEGS = { trousers: [0.088, 0.07, 0.06], narrow: [0.08, 0.058, 0.044] };
function legs(x, y, z, seated, [r0, r1, r2], b) {
  const ax = abs(x), [h, kn, an, seat] = b.she ? [0.078, 0.074, 0.066, b.hips + 0.008] : [0.088, 0.094, 0.097, 0.172];
  if (!seated) {
    const d = smin(roundCone(ax, y, z, h, 0.8, 0, kn, 0.46, 0.014, r0, r1), roundCone(ax, y, z, kn, 0.46, 0.014, an, 0.1, 0, r1, r2), 0.02);
    return smin(d, ellipsoid(x, y - 0.8, z, seat, 0.1, 0.118), 0.05); // the seat of the trousers
  }
  const d = smin(roundCone(ax, y, z, h + 0.004, 0.085, 0.03, kn + 0.008, 0.098, 0.43, r0, r1), roundCone(ax, y, z, kn + 0.008, 0.098, 0.43, kn + 0.008, -0.39, 0.415, r1, r2), 0.03);
  return smin(d, ellipsoid(x, y - 0.11, z - 0.03, seat + 0.006, 0.11, 0.135), 0.05);
}
function shoes(x, y, z, seated, b) {
  const f = seated ? -0.48 : 0, k = b.she ? 0.86 : 1;
  return smax(ellipsoid(abs(x) - (b.she ? (seated ? 0.082 : 0.068) : 0.099), y - f - 0.028 * k, z - (seated ? 0.46 : 0.04), 0.053 * k, 0.05 * k, 0.1 * k), f - y, 0.008);
}

/** Cloth that hangs from the waist to a hem. On her it follows the waist and the hips and then flares; on him it falls straight. */
function fall(x, y, z, hem, flare, b) {
  const t = smooth(0.92, hem, y), wide = b.she ? 0.112 + (b.hips + 0.02 - 0.112) * smooth(0.92, 0.78, y) : 0.176;
  const rx = wide + flare * t, rz = (b.she ? 0.105 + 0.03 * smooth(0.92, 0.78, y) : 0.128) + flare * 0.8 * t;
  const folds = 0.004 * cos(atan2(x, z) * 9 + 1) * t * smooth(0, 0.3, flare * 10);
  return smax(smax((len(x / rx, z / rz) - 1) * rz - folds, y - 0.95, 0.04), hem - y, 0.008);
}

/* What is worn on top. `hem` is where it ends on a standing figure; `reach` is how far over the knees it lies when seated;
   `sleeve` is how far down the arm it comes (up to 1 is on the upper arm, up to 2 on the forearm); `roll` thickens the end of it. */
const TOPS = {
  shirt: { thick: 0.011, hem: 0.76, flare: 0.004, reach: 0, sleeve: 0.92, roll: 0.007, neck: 0.056, neckAt: 1.168, collar: "points" },
  hoodie: { thick: 0.02, hem: 0.74, flare: 0.006, reach: 0, sleeve: 1.93, roll: 0.006, neck: 0.078, neckAt: 1.158, collar: "hood" },
  kurta: { thick: 0.012, hem: 0.44, flare: 0.022, reach: 0.36, sleeve: 1.9, roll: 0, neck: 0.062, neckAt: 1.158, collar: "band" },
  kurti: { thick: 0.01, hem: 0.5, flare: 0.03, reach: 0.3, sleeve: 1.5, roll: 0, neck: 0.07, neckAt: 1.15, collar: null },
};

/**
 * A figure in one pose. `s` is { build, top, legs, arms: { standing: [left, right], seated: [left, right] }, wear?: [...], bangles?: [0, 1], chain? }.
 * `wear` lists what is carried or put on: "pen", "phones", "jacket", "lanyard", "pack", "book". `bangles` names the wrists that have them.
 */
export function makeBody(id, pose, s) {
  const seated = pose === "seated", b = s.build, T = TOPS[s.top], wear = new Set(s.wear ?? []);
  const torso = seated ? toTorso : (x, y, z) => [x, y, z];
  const stand = b.she && !seated ? sway : (x, y) => [x, y];
  const arms = armsOf(b, s.arms[pose]);
  const A = [0, 0, 0];
  const bump = (x, y, z) => 0.0026 * noise(x * 9 + 3, y * 9, z * 9 + 7); // pressed by fingers, never quite even
  /** How far forward the chest comes at a height, to set a pocket or a card on it. */
  const chest = (x, y) => { let lo = 0, hi = 0.3; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (core(x, y, m, b) - T.thick < 0) lo = m; else hi = m; } return lo; };
  const over = wear.has("jacket") ? 0.011 : 0, zPen = chest(0.082, 1.0), zCard = chest(0, 0.87) + over, zCup = chest(0.085, 1.085), zPoint = chest(0.03, 1.078);
  const straps = b.she ? 0.084 : 0.105, held = arms.bones[1].w; // a book is held by the right hand

  /** The top: the torso's cloth, what hangs below the waist, and the sleeves. Returns [cloth, the same without the sleeves]. */
  function top(x, y, z, tx, ty, tz, body, legD) {
    let d = body - T.thick;
    if (seated) {
      d = smax(d, 0.72 - ty, 0.03); // the torso's cloth, down to the lap
      const lap = T.reach ? smax(legD - T.thick, z - T.reach - 0.05 * abs(x), 0.012) : ellipsoid(x, y - 0.17, z - 0.04, 0.186, 0.15, 0.14);
      d = smin(d, smax(lap, -y - 0.02, 0.01), 0.04);
    } else d = smin(smax(d, 0.84 - ty, 0.03), fall(x, y, z, T.hem, T.flare, b), b.she ? 0.03 : 0.045);
    d = carve(d, sphere(tx, ty - T.neckAt, tz - 0.035, T.neck), 0.014); // the neck opening
    if (T.collar === "points") {
      // a shirt collar: it stands round the back of the neck and its two points lie on the chest, open at the throat
      const up = smax(torus(tx, (ty - 1.15 + 0.3 * tz) * 0.7, tz + 0.006, 0.066, 0.017), tz - 0.03, 0.02);
      const point = roundCone(abs(tx), ty, tz / 0.6, 0.064, 1.142, 0.02 / 0.6, 0.03, 1.078, zPoint / 0.6, 0.026, 0.009) * 0.6;
      d = smin(d, smin(up, point, 0.014), 0.007);
      d -= 0.0024 * smooth(0.015, 0.01, abs(tx)) * smooth(0, 0.02, tz) * smooth(1.08, 1.05, ty); // the placket below it
    } else if (T.collar === "band") {
      d = smin(d, carve(torus(tx, (ty - 1.152 + 0.2 * tz) * 0.62, tz + 0.004, 0.066, 0.0165), max(abs(tx) - 0.012, -tz), 0.008), 0.01);
      d = carve(d, box(tx, ty - 1.04, tz - 0.14, 0.0045, 0.075, 0.06, 0.002), 0.005); // a short opening down the chest
    } else if (T.collar === "hood") {
      d = smin(d, ellipsoid(tx, ty - 1.128, tz + 0.082, 0.112, 0.052, 0.062), 0.03); // the hood, lying on the shoulders
      d = smin(d, torus(tx, (ty - 1.138 + 0.3 * tz) * 0.8, tz + 0.006, 0.08, 0.018), 0.012);
      if (!seated) d = smin(d, smax(ellipsoid(x, y - 0.838, z - 0.112, 0.13, 0.06, 0.066), 0.79 - y, 0.01), 0.014); // the pouch
      if (!seated) d = smin(d, smax(fall(x, y, z, T.hem, T.flare, b) - 0.006, y - T.hem - 0.04, 0.006), 0.008); // a ribbed band at the hem
    }
    const plain = d;
    for (const i of [0, 1]) {
      const a = arms.bones[i], px = a.side * x, up = arms.limb(x, y, z, i, false), lo = arms.limb(x, y, z, i, true);
      const long = T.sleeve > 1, cut = long ? sleeveEnd(px, y, z, a.e, a.w, T.sleeve - 1) : sleeveEnd(px, y, z, a.s, a.e, T.sleeve);
      const whole = long ? smin(up, lo, 0.012) : up;
      let sl = smax(whole - T.thick, cut, 0.01);
      if (T.roll) sl = smin(sl, smax(smax(whole - T.thick - T.roll, cut, 0.006), -cut - 0.04, 0.006), 0.006); // a cuff, or a sleeve rolled to the elbow
      d = smin(d, sl, 0.022);
    }
    return [d, plain];
  }

  const neck = seated ? fromTorso([0, HEAD_AT, 0]) : [0, HEAD_AT, 0];
  return {
    name: `${id}-${pose}`,
    neck,
    min: seated ? [-0.38, -0.5, -0.32] : [-0.4, -0.02, -0.33],
    max: seated ? [0.38, 0.88, 0.68] : [0.4, 1.26, 0.36],
    cell: 0.0165,
    fine: [{ min: [-0.09, neck[1] - 0.12, neck[2] - 0.07], max: [0.09, neck[1] + 0.02, neck[2] + 0.125], cell: 0.007, ease: 2 }], // the collar and its edge on the throat, right under the face
    mats: ["cloth", "second", "skin", "prop"],
    parts(x0, y0, z, out) {
      const [x, y] = stand(x0, y0), [tx, ty, tz] = torso(x, y, z), k = bump(x, y, z);
      const body = core(tx, ty, tz, b), legD = legs(x, y, z, seated, LEGS[s.legs], b);
      arms.at(x, y, z, A);
      // under clothes there is no skin to paint: only the neck and the collarbones are left of the torso
      out[2] = smin(smin(smax(body, 0.98 - ty, 0.02), smin(A[0], A[1], 0.012), 0.022), A[2], 0.016) + k;
      const [cloth, plain] = top(x, y, z, tx, ty, tz, body, legD);
      // under a jacket the legs are the kurta's own cloth, and the second paint is the jacket's
      out[0] = (wear.has("jacket") ? min(cloth, legD) : cloth) + k;
      // under the collar the skin is set a little in, deeper the farther from its edge: two surfaces a hair apart are drawn as rags
      out[2] += min(0.8 * max(sphere(tx, ty - T.neckAt, tz - 0.035, T.neck), 0), 0.006) * smooth(1.0, 1.04, ty);
      out[1] = wear.has("jacket") ? 1 : legD + k;
      let prop = shoes(x, y, z, seated, b);
      for (const i of s.bangles ?? []) prop = min(prop, arms.bangles(x, y, z, i));
      if (wear.has("jacket")) {
        // a sleeveless jacket over the kurta, buttoned to a band collar, cut away a little below the last button
        let j = smax(smax(plain - 0.011, (seated ? 0.86 : 0.74) - ty, 0.01), abs(x) - b.shoulder - 0.034, 0.012);
        j = carve(j, sphere(tx, ty - 1.17, tz - 0.05, 0.1), 0.014);
        j = carve(j, box(tx, ty - 0.74, tz - 0.16, 0.05 * smooth(0.84, 0.72, ty), 0.1, 0.08, 0.004), 0.01);
        out[1] = min(out[1], carve(j, box(tx, ty - 0.95, tz - 0.16, 0.0028, 0.22, 0.06, 0.001), 0.003) + k);
      }
      if (wear.has("pen")) {
        out[0] -= 0.003 * smooth(0.004, 0, max(abs(tx - 0.085) - 0.034, abs(ty - 0.985) - 0.04)) * smooth(0.02, 0.06, tz); // the pocket it is clipped to
        prop = min(prop, capsule(tx, ty, tz, 0.074, 0.985, zPen + 0.007, 0.074, 1.052, zPen + 0.013, 0.009));
      }
      if (wear.has("phones")) {
        // headphones round the neck: the band behind, a cup on each collarbone
        const band = smax(torus(tx, (ty - 1.15 + 0.3 * tz) * 0.9, tz + 0.01, 0.098, 0.013), tz - zCup + 0.02, 0.008);
        prop = min(prop, smin(band, ellipsoid(abs(tx) - 0.088, ty - 1.082, tz - zCup - 0.004, 0.036, 0.05, 0.026), 0.014));
      }
      if (wear.has("lanyard")) {
        // a strap that lies on the chest, and the card at the end of it
        const strap = max(abs(plain - over - 0.004) - 0.007, abs(abs(tx) - 0.064 * smooth(0.9, 1.12, ty)) - 0.011, 0.9 - ty, ty - 1.118, -tz - 0.02);
        prop = min(prop, strap, box(tx, ty - 0.858, tz - zCard - 0.009, 0.046, 0.058, 0.007, 0.006));
      }
      if (wear.has("pack")) {
        // a backpack: two straps over the shoulders and the bag behind
        const strap = max(abs(plain - 0.004) - 0.0065, abs(abs(tx) - straps) - (b.she ? 0.016 : 0.02), 0.9 - ty);
        prop = min(prop, smin(strap, box(tx, ty - 0.985, tz + 0.175 - (b.she ? 0.02 : 0), straps + 0.03, 0.165, 0.062, 0.05), 0.012));
      }
      if (wear.has("book") && !seated) {
        // a notebook held to the chest in the crook of the right arm, as Priya holds her file
        const cx = held[0] + 0.023, c = cos(0.42), sn = sin(0.42), lx = c * (x + cx) - sn * (z - held[2] + 0.058), lz = sn * (x + cx) + c * (z - held[2] + 0.058);
        prop = min(prop, box(lx, y - held[1] - 0.118, lz, 0.085, 0.112, 0.016, 0.008));
      }
      out[3] = prop;
      return out;
    },
    join: (o) => smin(smin(smin(o[2], o[1], 0.008), o[0], 0.02), o[3], 0.006), // a collar that meets the throat in a sharp crease is torn by the grid: it runs into it softly
    /** [1: no border; then, for skin, the painter's chain and finger lines] */
    extra(x0, y0, z) {
      const o = this.parts(x0, y0, z, [0, 0, 0, 0]);
      if (o[2] > min(o[0], o[1], o[3]) + 0.004) return [1, 0, 0];
      const [x, y] = stand(x0, y0), [tx, ty, tz] = torso(x, y, z);
      return skinPaint(arms, s.chain, x, y, z, tx, ty, tz);
    },
  };
}
