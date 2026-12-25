// One body for the whole cast: a torso, arms with hands, and for everyone not in a saree (see saree.mjs) legs, shoes
// and a top: a shirt, a hoodie, a kurta or a kurti, with what that person carries.
// Metres, y up. A figure faces +z, so its left is +x. Standing, the floor is y = 0; seated, the chair seat is (the
// floor is then y = -0.48). The torso is sculpted once, in standing coordinates, and both poses reuse it.

import { box, capsule, carve, ellipsoid, len, noise, roundCone, smax, smin, smooth, sphere, torus } from "./sdf.mjs";
import { HEAD_AT } from "./head.mjs";

const { abs, atan2, cos, sin, min, max } = Math;

// ---------- anatomy, shared with saree.mjs ----------

/** Two builds. Everything else about a person is clothes and a head. */
export const WOMAN = { shoulder: 0.185, waist: 0.122, chest: 0.152, bust: 1, belly: 0, neck: 0.06, limb: 1 };
export const MAN = { shoulder: 0.202, waist: 0.134, chest: 0.16, bust: 0, belly: 0, neck: 0.066, limb: 1.06 };
export const shoulderOf = (b) => [b.shoulder, 1.052, -0.012];
export const mirror = ([x, y, z]) => [-x, y, z];

export function core(x, y, z, b = WOMAN) {
  let d = roundCone(x, y, z / 0.78, 0, 0.8, 0, 0, 0.985, 0, b.waist, b.chest) * 0.78; // waist up to the ribs
  if (b.bust) d = smin(d, ellipsoid(x, y - 0.985, z - 0.058, 0.128, 0.078, 0.072), 0.05); // one soft fullness, no more
  if (b.belly) d = smin(d, ellipsoid(x, y - 0.87, z - 0.04, 0.135, 0.11, 0.08 + 0.06 * b.belly), 0.06);
  d = smin(d, roundCone(abs(x), y, z, 0.02, 1.108, -0.012, b.shoulder, 1.052, -0.012, 0.06, 0.057), 0.05);
  return smin(d, roundCone(x, y, z, 0, 1.06, -0.008, 0, 1.2, 0.004, b.neck, b.neck - 0.008), 0.035); // neck
}
export const upper = (x, y, z, s, e, k = 1) => roundCone(x, y, z, s[0], s[1], s[2], e[0], e[1], e[2], 0.06 * k, 0.047 * k);
export const fore = (x, y, z, e, w, k = 1) => roundCone(x, y, z, e[0], e[1], e[2], w[0], w[1], w[2], 0.047 * k, 0.036 * k);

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

/* How an arm is held. Each is written for the left arm (+x) as [elbow, wrist] from the shoulder joint's x, and a frame
   that takes a point to the hand's own space, or nothing where the hand is out of sight. The right arm is the mirror. */
export const ARMS = {
  /** Hanging at the side, palm in. */
  side: { at: (sx) => [[sx + 0.079, 0.84, -0.008], [sx + 0.073, 0.655, 0.045]], hand: (x, y, z, w) => [-(x - w[0]), y - w[1] + 0.012, z - w[2]] },
  /** Forearm across the body, holding something to the chest. */
  hold: { at: (sx) => [[sx + 0.067, 0.85, 0.02], [sx - 0.08, 0.812, 0.182]], hand: (x, y, z, w) => [-(z - w[2]) + 0.006, x - w[0] + 0.012, y - w[1] - 0.004] },
  /** Hand in a trouser pocket. */
  pocket: { at: (sx) => [[sx + 0.088, 0.86, -0.045], [0.152, 0.722, 0.04]] },
  /** Both hands in the pouch of a hoodie. */
  pouch: { at: (sx) => [[sx + 0.078, 0.872, -0.005], [0.085, 0.836, 0.112]] },
  /** Hands clasped behind the back. */
  back: { at: (sx) => [[sx + 0.07, 0.86, -0.075], [0.055, 0.79, -0.152]] },
  /** Hand up on the strap of a backpack. */
  strap: { at: (sx) => [[sx + 0.062, 0.89, 0.055], [0.132, 1.0, 0.142]], hand: (x, y, z, w) => [-(z - w[2]) + 0.012, -(y - w[1]) - 0.02, x - w[0]] },
  /** Seated: forearms on the desk, one hand laid over the other. */
  desk: { seated: true, at: () => [[0.262, 0.515, 0.35], [0.034, 0.512, 0.465]], hand: (x, y, z, w) => [-(y - w[1]), -(-0.26 * (x - w[0]) + 0.966 * (z - w[2])), 0.966 * (x - w[0]) + 0.26 * (z - w[2])] },
  /** Seated: hands on the knees. */
  lap: { seated: true, at: (sx) => [[sx + 0.07, 0.4, 0.2], [0.145, 0.212, 0.325]], hand: (x, y, z, w) => [-(y - w[1]) - 0.3 * (z - w[2]), -(-0.1 * (x - w[0]) + 0.95 * (z - w[2])) + 0.3 * (y - w[1]), 0.995 * (x - w[0]) + 0.1 * (z - w[2])] },
};

/** Both arms of a figure: their bones, and for any point the upper arms, the forearms, the hands and the painter's finger lines. */
export function armsOf(build, [left, right]) {
  const S0 = shoulderOf(build);
  const one = (how, side) => {
    const [e, w0] = ARMS[how].at(build.shoulder), s = ARMS[how].seated ? fromTorso(S0) : S0;
    const w = how === "desk" && side < 0 ? [w0[0], w0[1] + 0.021, w0[2]] : w0; // the right hand lies on the left
    return { s, e, w, frame: ARMS[how].hand, side };
  };
  const arms = [one(left, 1), one(right, -1)], k = build.limb;
  return {
    bones: arms,
    /** out = [upper arms, forearms, hands]; each arm is measured in its own mirror */
    at(x, y, z, out) {
      out[0] = out[1] = out[2] = 1;
      for (const a of arms) {
        const px = a.side * x;
        out[0] = min(out[0], upper(px, y, z, a.s, a.e, k));
        out[1] = min(out[1], fore(px, y, z, a.e, a.w, k));
        if (a.frame) { const h = a.frame(px, y, z, a.w); out[2] = smin(out[2], hand(h[0], h[1], h[2]), 0.012); }
      }
      return out;
    },
    /** The upper arm (or the forearm) of one side only, for sleeves. */
    limb: (x, y, z, i, lower) => { const a = arms[i], px = a.side * x; return lower ? fore(px, y, z, a.e, a.w, k) : upper(px, y, z, a.s, a.e, k); },
    lines(x, y, z) {
      let best = [0, 0, 0], near = 0.012;
      for (const a of arms) if (a.frame) { const h = a.frame(a.side * x, y, z, a.w), d = hand(h[0], h[1], h[2]); if (d < near) { near = d; best = fingers(h); } }
      return best;
    },
  };
}

// ---------- legs, shoes, and the tops ----------

/** Thigh, knee and ankle radii. */
const LEGS = { trousers: [0.088, 0.07, 0.06], narrow: [0.08, 0.058, 0.044] };
function legs(x, y, z, seated, [r0, r1, r2]) {
  const ax = abs(x);
  if (!seated) {
    const d = smin(roundCone(ax, y, z, 0.088, 0.8, 0, 0.094, 0.46, 0.014, r0, r1), roundCone(ax, y, z, 0.094, 0.46, 0.014, 0.097, 0.1, 0, r1, r2), 0.02);
    return smin(d, ellipsoid(x, y - 0.82, z, 0.172, 0.1, 0.118), 0.05); // the seat of the trousers
  }
  const d = smin(roundCone(ax, y, z, 0.092, 0.085, 0.03, 0.102, 0.098, 0.43, r0, r1), roundCone(ax, y, z, 0.102, 0.098, 0.43, 0.102, -0.39, 0.415, r1, r2), 0.03);
  return smin(d, ellipsoid(x, y - 0.11, z - 0.03, 0.178, 0.11, 0.135), 0.05);
}
const shoes = (x, y, z, seated) => { const f = seated ? -0.48 : 0; return smax(ellipsoid(abs(x) - 0.099, y - f - 0.028, z - (seated ? 0.46 : 0.04), 0.053, 0.05, 0.1), f - y, 0.008); };

/** Cloth that hangs from the waist to a hem, with a little flare and a few soft folds. */
function fall(x, y, z, hem, flare) {
  const t = smooth(0.92, hem, y), rx = 0.176 + flare * t, rz = 0.128 + flare * 0.8 * t;
  const folds = 0.004 * cos(atan2(x, z) * 9 + 1) * t * smooth(0, 0.3, flare * 10);
  return smax(smax((len(x / rx, z / rz) - 1) * rz - folds, y - 0.95, 0.04), hem - y, 0.008);
}

/* What is worn on top. `hem` is where it ends on a standing figure; `reach` is how far over the knees it lies when seated;
   `sleeve` is how far down the arm it comes (up to 1 is on the upper arm, up to 2 on the forearm); `roll` thickens the end of it. */
const TOPS = {
  shirt: { thick: 0.011, hem: 0.76, flare: 0.004, reach: 0, sleeve: 0.92, roll: 0.007, neck: 0.056, neckAt: 1.168, collar: "points" },
  hoodie: { thick: 0.02, hem: 0.74, flare: 0.006, reach: 0, sleeve: 1.93, roll: 0.006, neck: 0.078, neckAt: 1.158, collar: "hood" },
  kurta: { thick: 0.012, hem: 0.44, flare: 0.022, reach: 0.36, sleeve: 1.9, roll: 0, neck: 0.062, neckAt: 1.158, collar: "band" },
  kurti: { thick: 0.011, hem: 0.5, flare: 0.03, reach: 0.3, sleeve: 1.5, roll: 0, neck: 0.078, neckAt: 1.15, collar: null },
};

/**
 * A figure in one pose. `s` is { build, top, legs, arms: { standing: [left, right], seated: [left, right] }, wear?: [...] }.
 * `wear` lists what is carried or put on: "pen", "phones", "jacket", "lanyard", "pack", "book".
 */
export function makeBody(id, pose, s) {
  const seated = pose === "seated", b = s.build, T = TOPS[s.top], wear = new Set(s.wear ?? []);
  const torso = seated ? toTorso : (x, y, z) => [x, y, z];
  const arms = armsOf(b, s.arms[pose]);
  const A = [0, 0, 0];
  const bump = (x, y, z) => 0.0026 * noise(x * 9 + 3, y * 9, z * 9 + 7); // pressed by fingers, never quite even
  /** How far forward the chest comes at a height, to set a pocket or a card on it. */
  const chest = (x, y) => { let lo = 0, hi = 0.3; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (core(x, y, m, b) - T.thick < 0) lo = m; else hi = m; } return lo; };
  const over = wear.has("jacket") ? 0.011 : 0, zPen = chest(0.082, 1.0), zCard = chest(0, 0.87) + over, zCup = chest(0.085, 1.085), zPoint = chest(0.03, 1.078);

  /** The top: the torso's cloth, what hangs below the waist, and the sleeves. Returns [cloth, the same without the sleeves]. */
  function top(x, y, z, tx, ty, tz, body, legD) {
    let d = body - T.thick;
    if (seated) {
      d = smax(d, 0.72 - ty, 0.03); // the torso's cloth, down to the lap
      const over = T.reach ? smax(legD - T.thick, z - T.reach - 0.05 * abs(x), 0.012) : ellipsoid(x, y - 0.17, z - 0.04, 0.186, 0.15, 0.14);
      d = smin(d, smax(over, -y - 0.02, 0.01), 0.04);
    } else d = smin(smax(d, 0.84 - ty, 0.03), fall(x, y, z, T.hem, T.flare), 0.045);
    d = carve(d, sphere(tx, ty - T.neckAt, tz - 0.035, T.neck), 0.014); // the neck opening
    if (T.collar === "points") {
      // a shirt collar: it stands round the back of the neck and its two points lie on the chest, open at the throat
      const stand = smax(torus(tx, (ty - 1.15 + 0.3 * tz) * 0.7, tz + 0.006, 0.066, 0.017), tz - 0.03, 0.02);
      const point = roundCone(abs(tx), ty, tz / 0.6, 0.064, 1.142, 0.02 / 0.6, 0.03, 1.078, zPoint / 0.6, 0.026, 0.009) * 0.6;
      d = smin(d, smin(stand, point, 0.014), 0.007);
      d -= 0.0024 * smooth(0.015, 0.01, abs(tx)) * smooth(0, 0.02, tz) * smooth(1.08, 1.05, ty); // the placket below it
    } else if (T.collar === "band") {
      d = smin(d, carve(torus(tx, (ty - 1.152 + 0.2 * tz) * 0.62, tz + 0.004, 0.066, 0.0165), max(abs(tx) - 0.012, -tz), 0.008), 0.01);
      d = carve(d, box(tx, ty - 1.04, tz - 0.14, 0.0045, 0.075, 0.06, 0.002), 0.005); // a short opening down the chest
    } else if (T.collar === "hood") {
      d = smin(d, ellipsoid(tx, ty - 1.128, tz + 0.082, 0.112, 0.052, 0.062), 0.03); // the hood, lying on the shoulders
      d = smin(d, torus(tx, (ty - 1.138 + 0.3 * tz) * 0.8, tz + 0.006, 0.08, 0.018), 0.012);
      if (!seated) d = smin(d, smax(ellipsoid(x, y - 0.838, z - 0.112, 0.13, 0.06, 0.066), 0.79 - y, 0.01), 0.014); // the pouch
      if (!seated) d = smin(d, smax(fall(x, y, z, T.hem, T.flare) - 0.006, y - T.hem - 0.04, 0.006), 0.008); // a ribbed band at the hem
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

  return {
    name: `${id}-${pose}`,
    neck: seated ? fromTorso([0, HEAD_AT, 0]) : [0, HEAD_AT, 0],
    min: seated ? [-0.38, -0.5, -0.32] : [-0.4, -0.02, -0.33],
    max: seated ? [0.38, 0.88, 0.68] : [0.4, 1.26, 0.36],
    cell: s.near ? 0.0145 : 0.0165,
    mats: ["cloth", "second", "skin", "prop"],
    parts(x, y, z, out) {
      const [tx, ty, tz] = torso(x, y, z), k = bump(x, y, z);
      const body = core(tx, ty, tz, b), legD = legs(x, y, z, seated, LEGS[s.legs]);
      arms.at(x, y, z, A);
      // under clothes there is no skin to paint: only the neck and the collarbones are left of the torso
      out[2] = smin(smin(smax(body, 0.98 - ty, 0.02), smin(A[0], A[1], 0.012), 0.022), A[2], 0.016) + k;
      const [cloth, plain] = top(x, y, z, tx, ty, tz, body, legD);
      // under a jacket the legs are the kurta's own cloth, and the second paint is the jacket's
      out[0] = (wear.has("jacket") ? min(cloth, legD) : cloth) + k;
      out[1] = wear.has("jacket") ? 1 : legD + k;
      let prop = shoes(x, y, z, seated);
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
        const strap = max(abs(plain - 0.004) - 0.0065, abs(abs(tx) - 0.105) - 0.02, 0.9 - ty);
        prop = min(prop, smin(strap, box(tx, ty - 0.985, tz + 0.175, 0.135, 0.165, 0.062, 0.05), 0.012));
      }
      if (wear.has("book") && !seated) {
        // a notebook held to the chest, as Priya holds her file
        const c = cos(0.42), sn = sin(0.42), lx = c * (x + 0.128) - sn * (z - 0.124), lz = sn * (x + 0.128) + c * (z - 0.124);
        prop = min(prop, box(lx, y - 0.93, lz, 0.085, 0.112, 0.016, 0.008));
      }
      out[3] = prop;
      return out;
    },
    join: (o) => smin(smin(smin(o[2], o[1], 0.008), o[0], 0.01), o[3], 0.006),
    /** [1: no border, then for skin the painter's finger lines] */
    extra(x, y, z) {
      const o = this.parts(x, y, z, [0, 0, 0, 0]);
      if (o[2] <= min(o[0], o[1], o[3]) + 0.004) { const f = arms.lines(x, y, z); return [1, f[1], f[2]]; }
      return [1, 0, 0];
    },
  };
}
