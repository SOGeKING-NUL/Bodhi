// A saree: pleats in front, the pallu over the left shoulder and down the back, a blouse under it. It is draped on the
// woman's build in body.mjs and follows it: in at the waist, out over the hips, straight down, and a flare at the hem.
// Priya's has a file on her right arm; Meenakshi's has her braid over her right shoulder.

import { armsOf, core, fromTorso, skinPaint, sleeveEnd, SOFTER, sway, toTorso, upper, WOMAN } from "./body.mjs";
import { box, carve, clamp, ellipsoid, len, mix, noise, smax, smin, smooth, sphere, turn } from "./sdf.mjs";
import { HEAD_AT } from "./head.mjs";

const { abs, atan2, cos, sin, min, PI } = Math;


// The pallu is cloth modelled onto the torso, as it would be in clay: a band from her right hip that spreads over
// the whole of her left shoulder, then a fall down the left of her back. Each piece leaves in EDGE how far in from its edge the
// point is, and that becomes the zari border.
let EDGE = 0;
const BAND = { ax: -0.19, ay: 0.79, ux: 0.741, uy: 0.672, l: 0.459 };
/** Where the pallu lies on her shoulder: the middle of it, and half its width. */
const ON = 0.136, HALF = 0.086;

function palluOver(x, y, z, base) {
  const rx = x - BAND.ax, ry = y - BAND.ay;
  const t = (rx * BAND.ux + ry * BAND.uy) / BAND.l, s = ry * BAND.ux - rx * BAND.uy;
  const w = mix(0.115, 0.076, smooth(0, 1, t)), up = smooth(1.0, 1.06, y); // up: over the shoulder, where it is measured across x
  const across = mix(s / w, (ON - x) / HALF, up); // 1 at the edge by her neck, -1 at the outer edge: it lies on the shoulder, clear of the neck
  const edge = mix(w, HALF, up) * (1 - abs(across));
  EDGE = across > 0 ? edge : mix(edge, 1, up); // over the shoulder only the edge by her neck is bordered: the other lies down her arm
  const gathers = 0.0055 * cos(across * PI * 3) * smooth(0.1, 0.9, t);
  return smax(smax(base - 0.018 - gathers, -edge, 0.014), mix(-(z + 0.035), 0.97 - y, up), 0.02);
}
/** The fall down the back: it widens and its folds deepen towards the end. `base` bridges the hollow of the back. */
function palluBack(x, y, z, base, bottom) {
  const fall = smooth(1.06, bottom, y), w = HALF + 0.026 * fall, across = (x - ON + 0.02 * fall) / w;
  const edge = min(w * (1 - abs(across)), (y - bottom) * 0.7);
  EDGE = across > 0 ? mix(1, edge, smooth(0.1, 0.3, fall)) : edge; // the outer border starts below the shoulder
  const folds = 0.0065 * cos(across * PI * 3.5) * (0.35 + 0.65 * fall);
  return smax(smax(smax(base - 0.018 - folds, -edge, 0.014), z + 0.03, 0.02), y - 1.1, 0.02);
}

/** Knife pleats across u: a slow rise and a quick fall, 0 to 1. */
const pleat = (u) => { const w = u * 3 + 0.5, s = w - Math.floor(w); return s < 0.78 ? s / 0.78 : (1 - s) / 0.22; };

/** The saree below the waist, standing: tied at the waist, out over the hips, in a little to the knees, a flare at the hem, and a fan of pleats in front. */
function skirt(x, y, z) {
  const th = atan2(x, z), flare = 1 - smooth(0, 0.5, y);
  const rx = mix(WOMAN.hips + 0.024, WOMAN.waist + 0.017, smooth(0.76, 0.89, y)) - 0.016 * smooth(0.7, 0.42, y) + 0.054 * flare * flare, rz = rx * 0.8 + 0.012 * flare;
  const u = (th - 0.17) / mix(0.78, 0.3, smooth(0, 0.82, y)); // across the fan, -1 to 1
  const fan = 1 - smooth(0.7, 1.08, abs(u)), open = 0.35 + 0.65 * smooth(0.82, 0.25, y);
  const lift = fan * (0.014 + 0.03 * flare + 0.021 * (pleat(u) - 0.5) * open)
    + (1 - fan) * (0.0065 * sin(17 * y + 5 * th) * smooth(0.02, 0.2, y) * smooth(0.8, 0.6, y) + 0.008 * cos(7 * th + 1.3) * flare * flare);
  EDGE = y;
  return smax(smax((len(x / rx, z / rz) - 1) * rz - lift, y - 0.885, 0.02), -y, 0.006);
}

/** The saree below the waist, seated (the seat is y = 0, the floor y = -0.48): hips, a lap, then a fall from the knees. */
function lap(x, y, z) {
  let d = ellipsoid(x, y - 0.19, z - 0.1, 0.182, 0.19, 0.125);
  // two thighs under one cloth: a shallow valley runs between the knees
  d = smin(d, box(x, y - 0.1, z - 0.25, 0.205, 0.095, 0.2, 0.085) + 0.014 * (1 - smooth(0, 0.1, abs(x))) * smooth(0.12, 0.38, z), 0.06);
  const u = clamp((x + 0.03) / 0.19, -1, 1), fan = 1 - smooth(0.7, 1.05, abs(u)), low = smooth(0.12, -0.1, y);
  d = smin(d, box(x, y + 0.19, z - 0.4, 0.2 + 0.02 * low, 0.29, 0.075 + 0.02 * low + fan * low * 0.024 * (pleat(u) - 0.5), 0.06), 0.05);
  EDGE = y + 0.48;
  return smax(d, -(y + 0.48), 0.006);
}

// ---------- the two poses ----------

/** A braid from the nape, over the right shoulder and down the front, in torso space. Returns its distance and how far along it a point is. */
const BRAID = [[-0.03, 1.262, -0.125], [-0.1, 1.17, -0.066], [-0.118, 1.085, 0.04], [-0.098, 0.985, 0.112], [-0.088, 0.85, 0.118]];
function braid(x, y, z) {
  let d = 1, t = 0, run = 0;
  for (let n = 0; n < BRAID.length - 1; n++) {
    const a = BRAID[n], b = BRAID[n + 1], l = len(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const h = clamp(((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1]) + (z - a[2]) * (b[2] - a[2])) / (l * l));
    const here = len(x - a[0] - (b[0] - a[0]) * h, y - a[1] - (b[1] - a[1]) * h, z - a[2] - (b[2] - a[2]) * h);
    if (here < d) { d = here; t = run + h * l; }
    run += l;
  }
  // plaited: it swells and narrows along its length, and ends in a tuft below the tie
  const end = smooth(0.5, 0.58, t);
  return [d - (0.0235 - 0.006 * end + 0.0035 * cos(t * 200)) * (1 - 0.35 * smooth(0, 0.08, t) * 0), t];
}

/** A figure in a saree, in one pose. `carries` is "file" or "braid"; `bangles` names the wrists that have them; `near` is for people seen close.
    `soft` is the body for her softer head (the mesh is then named `-soft`): the softer neck, and a blouse cut round the base of it, so that
    the back of her neck is skin up to her hair. */
export function makeSaree(id, pose, { carries, bangles = [0, 1], near, soft }) {
  const BUILD = soft ? SOFTER : WOMAN;
  const seated = pose === "seated", arms = armsOf(BUILD, seated ? ["desk", "desk"] : ["side", carries === "file" ? "hold" : "side"]);
  const left = arms.bones[0], held = arms.bones[1].w;
  const torso = seated ? toTorso : (x, y, z) => [x, y, z];
  const stand = seated ? (x, y) => [x, y] : sway;
  const gold = (x, y, z) => min(1, ...bangles.map((i) => arms.bangles(x, y, z, i)));
  const below = seated ? lap : skirt;
  const bump = (x, y, z) => 0.0028 * noise(x * 9 + 3, y * 9, z * 9 + 7); // pressed by fingers, never quite even
  const A = [0, 0, 0];

  function file(x, y, z) {
    const [lx, lz] = turn(x + held[0] + 0.023, z - held[2] + 0.064, 0.42), [fx, fy] = turn(lx, y - held[1] - 0.133, 0.09); // in the crook of her right arm
    const d = box(fx, fy, lz, 0.097, 0.125, 0.0125, 0.007);
    return carve(d, box(fx, fy - 0.02, lz - 0.014, 0.075, 0.085, 0.0035, 0.002), 0.004); // a label pressed into the cover
  }

  const P = { d: [0, 0, 0], edge: [0, 0, 0] };
  /** All the saree there is at a point; P keeps each piece's distance and edge. `body` is the torso, `base` the torso and her left arm. */
  function cloth(x, y, z, tx, ty, tz, body, base) {
    P.d[0] = below(x, y, z); P.edge[0] = EDGE;
    P.d[1] = palluOver(tx, ty, tz, base); P.edge[1] = EDGE;
    P.d[2] = palluBack(tx, ty, tz, smin(body, P.d[0], 0.09), seated ? 0.64 : 0.47); P.edge[2] = EDGE;
    return smin(smin(P.d[0], P.d[1], 0.03), P.d[2], 0.012);
  }
  /** The blouse's sleeves, and how far in from their ends a point is. */
  const sleeves = (x, y, z) => min(...arms.bones.map((a, i) => smax(arms.limb(x, y, z, i, false) - 0.013, sleeveEnd(a.side * x, y, z, a.s, a.e, 0.58), 0.02)));

  return {
    name: `${id}-${pose}${soft ? "-soft" : ""}`,
    neck: seated ? fromTorso([0, HEAD_AT, 0]) : [0, HEAD_AT, 0],
    min: seated ? [-0.36, -0.5, -0.3] : [-0.4, -0.02, -0.33],
    max: seated ? [0.36, 0.88, 0.66] : [0.38, 1.3, 0.36],
    cell: near ? 0.0145 : 0.0165,
    mats: ["cloth", "blouse", "skin", "prop"],
    parts(x0, y0, z, out) {
      const [x, y] = stand(x0, y0), [tx, ty, tz] = torso(x, y, z), k = bump(x, y, z);
      const body = core(tx, ty, tz, BUILD);
      arms.at(x, y, z, A);
      out[2] = smin(smin(body, smin(A[0], A[1], 0.012), 0.022), A[2], 0.016) + k;
      let top = smax(smax(body - 0.01, 0.928 - ty, 0.02), -sphere(tx, ty - 1.138, tz - 0.04, 0.088), 0.03); // its edges thin away, so the paint line on them is clean
      if (soft) top = carve(top, sphere(tx, ty - 1.152, tz + 0.012, 0.086), 0.03); // and it stops where her neck begins, all the way round
      // bangles are the blouse's paint with its border everywhere, which is gold
      out[1] = min(smin(top, sleeves(x, y, z), 0.02) + k, gold(x, y, z));
      out[0] = cloth(x, y, z, tx, ty, tz, body, smin(body, arms.limb(x, y, z, 0, false), 0.03)) + k;
      out[3] = carries === "braid" ? braid(tx, ty, tz)[0] : seated ? 1 : file(x, y, z);
      return out;
    },
    join: (o) => smin(smin(smin(o[2], o[1], 0.008), o[0], 0.014), o[3], 0.007),
    /** For cloth: [border: 0 at an edge of the saree or a sleeve and 1 well inside, 1 on the pallu, 1 where the butis are set out round her (standing) and 0 where across her (seated)].
        For skin: [1, the painter's finger lines]. For a braid: [1, the plait as a cosine and a sine]. */
    extra(x0, y0, z) {
      const o = this.parts(x0, y0, z, [0, 0, 0, 0]), nearest = min(o[0], o[1], o[2], o[3]);
      const [x, y] = stand(x0, y0), [tx, ty, tz] = torso(x, y, z);
      if (o[3] === nearest && carries === "braid") { const a = braid(tx, ty, tz)[1] * 200; return [1, 0.5 + 0.5 * cos(a), 0.5 + 0.5 * sin(a)]; }
      if (o[2] === nearest) return skinPaint(arms, 1.07, x, y, z, tx, ty, tz);
      if (o[1] < o[0]) {
        if (gold(x, y, z) < 0.006) return [0, 0, 0];
        // on the blouse only the sleeves are edged
        const hem = (a, i) => (arms.limb(x, y, z, i, false) < 0.02 ? -sleeveEnd(a.side * x, y, z, a.s, a.e, 0.58) : 1);
        return [(2.2 * min(...arms.bones.map(hem))) / 0.1, 0, 0];
      }
      const body = core(tx, ty, tz, BUILD);
      cloth(x, y, z, tx, ty, tz, body, smin(body, upper(x, y, z, left.s, left.e, BUILD.limb), 0.03));
      const i = P.d.indexOf(min(...P.d));
      return [(i > 0 ? 1.9 : 1) * P.edge[i] / 0.1, i > 0 ? 1 : 0, seated ? 0 : 1];
    },
  };
}
