// One head for the whole cast, so that they are a family: the same skull and the same places for the eyes, nose and
// mouth, with the build, the age, the hair and what is worn on the face changed per person.
// A woman's head and a man's are different skulls, not one head in two wigs: hers has a narrow jaw with soft corners, a
// small chin, round cheeks, a small nose, full lips, larger eyes and a slim neck; his has a heavy brow, a broad square
// jaw, a bigger nose and a thick neck. See WOMEN and MEN in cast.mjs.
// An adult's head, not a doll's: eyes at mid-height under a brow ridge, lids that lie over the eye, a nose with a
// bridge, two lips, cheekbones and a jaw. The neck joint is the origin, so the head can turn, tilt and nod on it.
// Only colour is painted at runtime (iris, lash line, brows, lips); where it goes is in landmarks.json.

import { readFileSync } from "node:fs";
import { capsule, carve, ellipsoid, len, noise, roundCone, smax, smin, smooth, sphere } from "./sdf.mjs";

const F = JSON.parse(readFileSync(new URL("../../app/lab/cabin/_people/landmarks.json", import.meta.url), "utf8"));
const { abs, atan2, cos, sin, min, max } = Math;

/** The height of the neck joint when a figure stands. */
export const HEAD_AT = 1.17;
const [EX, EY] = F.eye;

/** The bare skull: cranium, face, the corners of the jaw, the chin, and the top of the neck for the head to turn on. */
function base(x, y, z, s) {
  let d = ellipsoid(x, y - 0.25, z + 0.014, 0.129, 0.138, 0.15);
  d = smin(d, ellipsoid(x, y - 0.165, z - 0.024, 0.104 * s.jaw, 0.128, 0.108), 0.06);
  d = smin(d, ellipsoid(abs(x) - 0.06 * s.jaw, y - 0.102, z - 0.006, 0.034 * s.jaw * s.corner, 0.038 * s.corner, 0.05), 0.05); // the corner of the jaw: square on him, soft on her
  d = smin(d, ellipsoid(abs(x) - 0.046, y - 0.136, z - 0.064, 0.03 + 0.004 * s.cheek, 0.038 + 0.004 * s.cheek, 0.036 + 0.004 * s.cheek), 0.05 * s.cheek); // the soft of the cheek
  d = smin(d, ellipsoid(x, y - 0.064, z - 0.078, 0.04 * s.chin, 0.026 + 0.004 * s.chin, 0.034), 0.045);
  return smin(d, roundCone(x, y, z, 0, -0.02, 0, 0, 0.1, -0.004, s.neck, s.neck), 0.03);
}
/** How far forward the bare skull comes at a point of the face. Features are set on it, not at fixed depths. */
function front(s, x, y, of = base) {
  let a = 0, b = 0.26;
  for (let i = 0; i < 28; i++) { const m = (a + b) / 2; if (of(x, y, m, s) < 0) a = m; else b = m; }
  return a;
}

/** The skull with its face. */
function skullOf(s) {
  const ze = front(s, EX, EY), zb = front(s, 0, F.brow), bend = (zb - front(s, 0.09, F.brow)) / 0.0081; // the brow follows the skull round
  const zn = front(s, 0, 0.228), zt = front(s, 0, F.nose), zm = front(s, 0, F.mouth), zc = front(s, 0.07, 0.176);
  const N = s.nose, L = s.lips, old = s.age, K = s.eye;
  return (x, y, z) => {
    const ax = abs(x);
    let d = base(x, y, z, s);
    d = smin(d, ellipsoid(ax - 0.07, y - 0.176, z - (zc - 0.022), 0.034, 0.026, 0.03), 0.04); // cheekbones
    d = smin(d, ellipsoid(ax - 0.044, y - F.brow - 0.003, z - (zb - bend * ax * ax - 0.009), 0.05, 0.0115, 0.004 + 0.016 * s.brow), 0.026); // the brow ridge

    // the eye, K times the size of the family's (hers is larger): measured in its own units, about its own middle
    const ex = (ax - EX) / K, ey = (y - EY) / K - 0.07 * ex, ez = (z - ze) / K; // the outer corner sits a little higher
    if (s.lids) {
      d = carve(d, K * ellipsoid(ex + 0.002, ey - 0.001, ez - 0.018, 0.039, 0.023, 0.026), 0.02); // the socket under the brow
      d = smin(d, K * ellipsoid(ex, ey, ez + 0.022, 0.03, 0.0185, 0.022), 0.006); // the eye, shut in its lids
      const above = K * (ey - 0.0088 + 12.5 * ex * ex); // the upper lid lies over it and stops at the lash line
      d = smin(d, smax(K * ellipsoid(ex, ey, ez + 0.022, 0.0325, 0.021, 0.0248), -above, 0.003), 0.002);
      d = smin(d, K * ellipsoid(ex, ey + 0.0135 + 0.002 * old, ez + 0.0125, 0.024, 0.005 + 0.003 * old, 0.009), 0.014); // the lower lid, a soft roll
    } else d = carve(d, K * ellipsoid(ex, ey, ez - 0.021, 0.04, 0.027, 0.026), 0.03); // only a shallow hollow: this eye is all paint

    d = smin(d, roundCone(x, y, z, 0, 0.226, zn - 0.006, 0, F.nose + 0.006, zt + 0.015 * N, 0.009, 0.012 * N), 0.022); // the bridge
    d = smin(d, ellipsoid(x, y - F.nose, z - (zt + 0.0145 * N), 0.0145 * N, 0.0125, 0.0135), 0.012); // the tip
    d = smin(d, ellipsoid(ax - 0.0165 * N, y - (F.nose - 0.004), z - (zt + 0.002), 0.0095, 0.0095, 0.0115), 0.01); // the wings
    d = carve(d, sphere(ax - 0.0095 * N, y - (F.nose - 0.0125), z - (zt + 0.009), 0.005), 0.005);

    // the mouth: a soft muzzle, two lips, and the line between them
    d = smin(d, ellipsoid(x, y - (F.mouth + 0.004), z - (zm - 0.03), 0.048, 0.034, 0.036), 0.035);
    d = smin(d, ellipsoid(ax - 0.011, y - (F.mouth + 0.007 * L), z - (zm + 0.001), 0.0235, 0.0075 * L, 0.0105), 0.007);
    d = smin(d, ellipsoid(x, y - (F.mouth + 0.0055 * L), z - zm, 0.013, 0.006 * L, 0.0098), 0.006); // the middle of the upper lip, between its two halves
    d = smin(d, ellipsoid(x, y - (F.mouth - 0.0085 * L), z - (zm - 0.001), 0.0255, 0.0095 * L, 0.0115), 0.007);
    const line = y - F.mouth - 0.0045 * (x / 0.034) ** 2; // the corners turn up a little: kind, not grinning
    d = carve(d, ellipsoid(x, line, z - (zm + 0.0135), 0.036, 0.003, 0.0075), 0.004);
    d = carve(d, sphere(ax - 0.0385, y - (F.mouth + 0.0052), z - (zm + 0.001), 0.004), 0.009); // and are pressed in a little, as in a smile that has not quite begun
    d = carve(d, ellipsoid(x, y - (F.mouth - 0.024), z - (zm + 0.008), 0.02, 0.007, 0.01), 0.012); // the hollow under the lower lip
    if (old > 0) {
      // the years: a fold from the nose to the corner of the mouth, and a jaw that has dropped a little
      d = carve(d, capsule(ax, y, z, 0.025, F.nose - 0.006, zt + 0.004, 0.039, F.mouth - 0.004, zm - 0.006, 0.0035 * smooth(0.4, 1, old)), 0.011 * smooth(0.4, 1, old));
      d = smin(d, ellipsoid(ax - 0.052, y - 0.078, z - 0.045, 0.028, 0.024, 0.03), 0.03 * old);
    }

    const rx = ax - 0.132, ry = y - 0.2, rz = z + 0.012; // ears, standing out a little at the back
    d = smin(d, ellipsoid(rx + 0.007 + 0.4 * rz, ry, rz, 0.0115, 0.035, 0.0205), 0.008);
    return carve(d, ellipsoid(rx - 0.005 + 0.4 * rz, ry + 0.003, rz - 0.003, 0.007, 0.02, 0.011), 0.007);
  };
}

// ---------- hair ----------

/** The skull without a face, for hair to lie on. */
const dome = (x, y, z) => smin(ellipsoid(x, y - 0.25, z + 0.014, 0.129, 0.138, 0.15), ellipsoid(x, y - 0.165, z - 0.024, 0.102, 0.128, 0.108), 0.06);

/** The face and the ears, which hair leaves clear: under a hairline that is highest in the middle (`line`) and comes down
    at the temples, hair lies only behind a line just in front of the ear; and from the top of the ear down, only behind the ear. */
const clear = (x, y, z, line, temple = 0, ear = 0.226) => min(max(y - line + 4.2 * x * x, 0.024 + temple + 0.55 * max(y - 0.225, 0) - z), max(y - ear, -0.044 - z));
/** A cap of hair: `thick` over the skull, the hairline at `line` on the forehead, down to `nape` at the back. `ear` is how far down the ear it comes. */
function cap(x, y, z, { thick, line, nape, temple = 0, ear }) {
  return smax(carve(dome(x, y, z) - thick, clear(x, y, z, line, temple, ear), 0.022), nape - y, 0.02);
}
/** A woman's hair has body: thicker over the crown and fullest at the sides, where it covers the top of the ear. */
const full = (x, y, base) => base + 0.007 * smooth(0.27, 0.36, y) * smooth(0.005, 0.05, abs(x)) + 0.012 * smooth(0.34, 0.24, y) * smooth(0.06, 0.11, abs(x));
const HERS = { temple: 0.012, ear: 0.198 };
/** A coil of hair (a flattened ring with a knot in the middle), leaning back by `tip`. Returns the distance and the angle along the coil. */
function coil(x, y, z, [cx, cy, cz], tip, size) {
  const by = y - cy, bz = z - cz, c = cos(tip), s = sin(tip), px = x - cx, py = c * by - s * bz, pz = (s * by + c * bz) / 0.82;
  const ring = len(px, py) - 0.05 * size, twist = 2 * atan2(py, px) + 2 * atan2(pz, ring);
  const d = smin((len(ring, pz) - 0.041 * size) * 0.82 - 0.003 * size * cos(4 * twist), ellipsoid(px, py, pz * 0.82 + 0.02 * size, 0.04 * size, 0.04 * size, 0.03 * size), 0.02 * size);
  return [d, twist];
}
const parting = (x, y, z, at) => capsule(x, y, z, at, 0.395, 0.125, at, 0.405, -0.04, 0.007);
/** Strands that run round a line through `c`, from front to back: hair combed back to a knot. */
const round = (c) => (x, y, z) => 12 * atan2(z - c[2], y - c[1]);
/** Strands that fall: across the crown from a parting, and straight down the sides and the back. */
const fallen = (x, y, z) => 64 * z + 24 * x;
/** Strands that run from the forehead back over the crown. */
const swept = (x, y, z) => 70 * x + 26 * z;

const LOW = [-0.052, 0.078, -0.138], TOP = [0, 0.415, -0.05], SIDE = [0.104, 0.1, -0.1];
/** Each style is [form(x, y, z), comb(x, y, z) or null]. The comb gives an angle that stays the same along a strand. */
const HAIR = {
  // parted in the middle, combed back with some body, and coiled into a full bun low on the neck, a little to one side so that it shows from the front
  bun: [(x, y, z) => {
    const d = cap(x, y, z, { ...HERS, thick: full(x, y, 0.017), line: 0.3, nape: 0.085 });
    return smin(carve(d, parting(x, y, z, 0), 0.012), coil(x, y, z, LOW, 0.42, 0.92)[0], 0.026);
  }, (x, y, z) => { const [d, a] = coil(x, y, z, LOW, 0.42, 0.92); return d < 0.004 ? a : round(LOW)(x, y, z); }],
  // the same, drawn back to the nape where a braid begins (the braid itself lies on the body)
  braid: [(x, y, z) => {
    const d = cap(x, y, z, { ...HERS, thick: full(x, y, 0.017), line: 0.302, nape: 0.075 });
    return smin(carve(d, parting(x, y, z, 0), 0.012), ellipsoid(x + 0.02, y - 0.085, z + 0.128, 0.05, 0.042, 0.036), 0.03);
  }, round([0, 0.08, -0.14])],
  // a full knot on top of the head
  topbun: [(x, y, z) => {
    const d = cap(x, y, z, { ...HERS, thick: full(x, y, 0.014), line: 0.31, nape: 0.1 });
    return smin(d, coil(x, y, z, TOP, -1.2, 0.95)[0], 0.022);
  }, (x, y, z) => { const [d, a] = coil(x, y, z, TOP, -1.2, 0.95); return d < 0.004 ? a : 12 * atan2(z - TOP[2], TOP[1] - y); }],
  // a fringe cut straight across the brows, and a bun behind one ear
  fringe: [(x, y, z) => {
    let d = cap(x, y, z, { ...HERS, thick: full(x, y, 0.015), line: 0.33, nape: 0.095 });
    d = smin(d, smax(dome(x, y, z) - 0.018, max(0.262 + 0.05 * abs(x) - y, 0.03 - z), 0.008), 0.012);
    return smin(d, coil(x, y, z, SIDE, 0.3, 0.74)[0], 0.022);
  }, (x, y, z) => { const [d, a] = coil(x, y, z, SIDE, 0.3, 0.74); return d < 0.004 ? a : fallen(x, y, z); }],
  // long and open: down to the shoulder blades behind, and a lock over the front of each shoulder
  open: [(x, y, z) => {
    let d = cap(x, y, z, { ...HERS, thick: full(x, y, 0.018), line: 0.302, nape: 0.06 });
    d = carve(d, parting(x, y, z, 0.012), 0.012);
    const w = 0.122 + 0.02 * smooth(0.1, -0.2, y), fall = ellipsoid(x, (y + 0.02) * 0.62, z + 0.098 - 0.06 * smooth(0.12, -0.2, y), w, 0.16, 0.05);
    d = smin(d, fall - 0.004 * cos(x * 95) * smooth(0.14, 0, y), 0.03);
    const ax = abs(x), lock = smin(roundCone(ax, y, z, 0.128, 0.19, -0.03, 0.124, 0.03, 0.02, 0.03, 0.03), roundCone(ax, y, z, 0.124, 0.03, 0.02, 0.1, -0.15, 0.1, 0.03, 0.02), 0.03);
    return smin(d, lock - 0.003 * cos(z * 110 + ax * 60) * smooth(0.16, 0.05, y), 0.028);
  }, fallen],
  // a man's short hair with a side parting
  side: [(x, y, z) => {
    let d = cap(x, y, z, { thick: 0.01, line: 0.324, nape: 0.118, temple: 0.012 });
    d = smin(d, carve(ellipsoid(x - 0.022, y - 0.352, z - 0.01, 0.092, 0.05, 0.118), clear(x, y, z, 0.324), 0.014), 0.04);
    return carve(d, parting(x, y, z, -0.052), 0.012);
  }, fallen],
  // the same on a younger man: fuller, and falling a little over the forehead
  mop: [(x, y, z) => {
    let d = cap(x, y, z, { thick: 0.015, line: 0.318, nape: 0.112, temple: 0.014 });
    d = smin(d, carve(ellipsoid(x - 0.02, y - 0.358, z - 0.02, 0.1, 0.055, 0.125), clear(x, y, z, 0.318), 0.014), 0.04);
    d = smin(d, ellipsoid(x - 0.035, y - 0.318, z - 0.112, 0.06, 0.022, 0.03), 0.02);
    return carve(d, parting(x, y, z, -0.056), 0.012);
  }, fallen],
  // short at the sides, swept up and back in front
  quiff: [(x, y, z) => {
    let d = cap(x, y, z, { thick: 0.008, line: 0.326, nape: 0.12, temple: 0.012 });
    const lift = y - 0.356 - 0.22 * (z - 0.02);
    return smin(d, carve(ellipsoid(x - 0.008, lift, z - 0.035, 0.104, 0.036, 0.118) - 0.0035 * cos(x * 130 + z * 30), clear(x, y, z, 0.326), 0.012), 0.035);
  }, swept],
  // cropped close; with `thin`, it has gone back at the temples
  crop: [(x, y, z, s) => {
    let d = cap(x, y, z, { thick: 0.009, line: s.thin ? 0.338 : 0.322, nape: 0.118, temple: 0.012 });
    if (s.thin) d = carve(d, ellipsoid(abs(x) - 0.07, y - 0.345, z - 0.115, 0.03, 0.04, 0.04), 0.02);
    return d;
  }, fallen],
  // curls: a full head of them
  curls: [(x, y, z) => {
    let d = cap(x, y, z, { thick: 0.024, line: 0.33, nape: 0.108, temple: 0.02 });
    d -= 0.011 * noise(x * 46 + 1.5, y * 46, z * 46) + 0.005 * noise(x * 95, y * 95 + 4, z * 95);
    return carve(d, clear(x, y, z, 0.318, 0.01), 0.012);
  }, null],
};

/** Hair on the face, in the hair's paint. `skin` is the distance to the skull at the point. */
function whiskers(x, y, z, skin, s, zm) {
  let d = 1;
  if (s.beard) {
    // along the jaw and over the chin, up to the ears, with the mouth left clear
    const on = smax(smax(smax(skin - 0.009, y - 0.168 + 0.5 * max(z, 0), 0.02), -(z + 0.03), 0.02), 0.05 - y - 0.25 * z, 0.012);
    d = min(d, carve(on, ellipsoid(x, y - (F.mouth + 0.012), z - (zm + 0.01), 0.03, 0.019, 0.04), 0.012));
  }
  if (s.moustache) d = min(d, ellipsoid(abs(x) - 0.014, y - (F.mouth + 0.02) + 0.25 * abs(x), z - (zm + 0.006), 0.021, 0.0075, 0.011));
  return d;
}

/** Frames: two rims, a bridge, and arms back to the ears. Thick, as clay must be. */
function frames(x, y, z, kind, ze, zn) {
  const ax = abs(x), cx = ax - 0.052, cy = y - (EY - 0.001), zf = ze + 0.012 - 0.35 * max(ax - 0.05, 0);
  let rim;
  if (kind === "round") rim = abs(len(cx, cy) - 0.0245);
  else { const qx = abs(cx) - 0.0205, qy = abs(cy) - 0.011; rim = abs(len(max(qx, 0), max(qy, 0)) + min(max(qx, qy), 0) - 0.007); }
  let d = len(rim, z - zf) - 0.0038;
  d = min(d, capsule(ax, y, z, 0, EY + 0.008, zn + 0.011, 0.025, EY + 0.006, ze + 0.012, 0.0032));
  return min(d, capsule(ax, y, z, 0.081, EY + 0.006, ze + 0.001, 0.133, EY + 0.014, -0.012, 0.0032));
}

/** A drop at the lobe of each ear: a stud, or a stud with a small bell under it (a jhumka). */
function earrings(x, y, z, kind) {
  const ax = abs(x) - 0.133, d = sphere(ax, y - 0.166, z + 0.004, 0.0085);
  return kind === "jhumka" ? smin(d, ellipsoid(ax, y - 0.148, z + 0.004, 0.0105, 0.0115, 0.0105), 0.006) : d;
}

// ---------- her head: the softer faces ----------
// A woman's skull of her own, not his with the jaw narrowed. What makes a face read as a woman's, and as kind, is mostly
// its outline: a short lower face (the chin 20 mm higher than his), a forehead that stands upright under a higher
// hairline, temples narrower than the cheekbones, and one unbroken curve from cheek to a small round chin. On that: eyes
// that are open, a nose with a dip at its root, a mouth wide enough to be at rest with a level line and no dimples.
// Her measures are in landmarks.json (`hers`): the family's, then each woman's own, and the paint reads the same numbers.
// The skull is sculpted in its own coordinates, then set `sink` lower on the neck joint (a shorter jaw would otherwise
// leave the neck longer) and made `size` times as large: her face is narrower than his, and at the size she is mostly
// seen a figurine's face has to be read. A point of the skull is at ((x, y - sink, z) * size) from the joint.

const HER = F.hers;
/** How far back her ears sit. */
const EAR_Z = -0.006;

/** The cranium: narrow in front, at the temples, and widest high up behind the ears, so that seen from the front her head narrows
    again above them; and a forehead that stands up before it rounds back. */
function herCranium(x, y, z) {
  let d = ellipsoid(x, y - 0.252, z + 0.012, 0.104, 0.134, 0.148);
  d = smin(d, ellipsoid(x, y - 0.268, z + 0.054, 0.115, 0.114, 0.112), 0.04);
  return smin(d, ellipsoid(x, y - 0.286, z - 0.05, 0.08, 0.058, 0.076), 0.05);
}
/** Her bare skull. The face is an egg with its small end down and stops short of the chin, so the jaw rises towards the ear.
    Seen from above the egg is a wedge, not a ball: below the cheekbones it narrows towards the front, or the cheeks hang full beside the mouth.
    Under the jaw the clay is taken away between the chin and the neck: the jaw is a line of its own, with a shadow under it, and not the neck's front. */
function herBase(x, y, z, s) {
  const ax = abs(x), wedge = 1 + s.wedge * smooth(0, 0.1, z) * smooth(0.2, 0.1, y);
  let d = smin(herCranium(x, y, z), ellipsoid(x * wedge, y - 0.172, z - 0.024, 0.096 * s.wide, 0.11, 0.108) / wedge, 0.06);
  d = smin(d, ellipsoid(ax - 0.044 * s.jaw, y - 0.13, z - 0.012, 0.026 * s.jaw, 0.032, 0.05), 0.05); // the corner of the jaw, rounded away
  d = smin(d, ellipsoid(ax - 0.054, y - 0.176, z - 0.062, 0.025 + 0.004 * s.cheek, 0.033, 0.028), 0.06); // the apple of the cheek, high under the eye
  d = smin(d, ellipsoid(x, y - (s.chin + 0.026), z - 0.088, 0.026 * s.chinW, 0.025, 0.029), 0.05); // the chin: a small round pad, not a point and not a block
  d = smin(d, ellipsoid(ax - 0.03, y - (s.chin + 0.03), z - 0.05, 0.02, 0.018, 0.034), 0.04); // the line of the jaw between its corner and the chin: one even curve, with no step down to the chin
  d = carve(d, ellipsoid(x, y - (s.chin - 0.027), z - 0.016, 0.085, 0.05, 0.06), 0.038); // under the jaw
  // the top of her neck, for the head to turn on. It narrows downwards and stops just under the joint, so that it stays inside the body's
  // neck however the head is held: below her chin the neck that is seen is the body's
  return smin(d, roundCone(x, y, z, 0, s.sink - 0.01, 0, 0, 0.1, -0.004, s.neck - 0.0068, s.neck), 0.03);
}
/** How far out the side of her bare skull is at a height and a depth: where an ear sits. */
function herSide(s, y, z) {
  let a = 0, b = 0.2;
  for (let i = 0; i < 28; i++) { const m = (a + b) / 2; if (herBase(m, y, z, s) < 0) a = m; else b = m; }
  return a;
}

/** Her skull with its face. Returns the field, and where the eye, the root of the nose and the ear are, for what is worn. */
function herSkull(s) {
  const [hx, hy] = s.eye, W = s.eyeW, MW = s.mouthW, NW = s.noseW, lu = s.lipUp, ll = s.lipLow;
  const ze = front(s, hx, hy, herBase), zr = front(s, 0, 0.224, herBase), zt = front(s, 0, s.nose, herBase), zm = front(s, 0, s.mouth, herBase), zc = front(s, 0.066, 0.18, herBase);
  const zk = front(s, 0.04, s.mouth - 0.004, herBase), ear = herSide(s, 0.2, EAR_Z) + 0.003, mid = (s.up - s.low) / 2, half = (s.up + s.low) / 2;
  const field = (x, y, z) => {
    const ax = abs(x);
    let d = herBase(x, y, z, s);
    d = smin(d, ellipsoid(ax - 0.066 * s.wide, y - 0.181, z - (zc - 0.044), 0.029, 0.027, 0.031), 0.06); // cheekbones, high and soft: no plane under them
    d = smin(d, ellipsoid(ax - 0.04, y - (s.mouth - 0.004), z - (zk - 0.023), 0.02, 0.028, 0.024 + 0.003 * s.cheek), 0.045); // the soft of the cheek beside the mouth: no hollow between the apple and the chin

    // the eye: open, almond, its outer corner a little higher, under a thin lid. No brow ridge, and a socket so shallow by the nose that
    // nothing is dark between the eye's inner corner and the brow: a shadow there is a scowl
    const ex = ax - hx, ey = y - hy - s.tilt * ex, ez = z - ze;
    d = carve(d, ellipsoid(ex - 0.003, ey - mid, ez - 0.0225, W + 0.009, half + 0.013, 0.026), 0.02);
    d = smin(d, ellipsoid(ex, ey - mid, ez + 0.021, W + 0.003, half + 0.0075, 0.0215), 0.006); // the eye in its lids
    const above = ey - s.up * (1 - (ex / W) ** 2); // the upper lid lies over it and stops at the lash line
    d = smin(d, smax(ellipsoid(ex, ey - mid, ez + 0.021, W + 0.0055, half + 0.0098 + 0.002 * s.lid, 0.0236 + 0.001 * s.lid), -above, 0.003), 0.002);
    d = smin(d, ellipsoid(ex, ey + s.low + 0.0035, ez + 0.0125, 0.024, 0.005 + 0.002 * s.lid, 0.009), 0.014); // the lower lid, a soft roll

    // the nose, one form and not three: the forehead runs into the bridge in one slope with only a slight dip at the root, the bridge is
    // broad and soft, and the wings are small, set back and melted into the tip and the cheek
    d = carve(d, ellipsoid(x, y - 0.226, z - (zr + 0.0165), 0.026, 0.02, 0.0165), 0.02);
    d = smin(d, roundCone(x, y, z, 0, 0.214, zr - 0.009, 0, s.nose + 0.008, zt + 0.0105, 0.006, 0.0088), 0.018);
    d = smin(d, ellipsoid(x, y - (s.nose + 0.001), z - (zt + 0.0115), 0.0105, 0.0105, 0.012), 0.014);
    d = smin(d, ellipsoid(ax - (NW - 0.0062), y - (s.nose - 0.002), z - (zt - 0.0005), 0.0062, 0.0068, 0.009), 0.016);
    d = carve(d, sphere(ax - 0.0075, y - (s.nose - 0.0115), z - (zt + 0.0065), 0.0038), 0.005);

    // the mouth: a soft muzzle and two full lips. The line between them is one shallow curve, lowest in the middle and rising to the
    // corners: a smile at rest. The lower lip is fullest in its middle third and gone before the corner. No dimples: those are a smirk
    d = smin(d, ellipsoid(x, y - (s.mouth + 0.004), z - (zm - 0.031), 0.05, 0.034, 0.036), 0.035);
    const line = y - s.mouth - s.lift * (ax / MW) ** 2;
    d = smin(d, ellipsoid(ax - 0.3 * MW, line - 0.48 * lu, z - (zm + 0.001), 0.66 * MW, 0.55 * lu, 0.0105), 0.007);
    d = smin(d, ellipsoid(x, line - 0.44 * lu, z - zm, 0.013, 0.48 * lu, 0.0098), 0.006); // the middle of the upper lip, between its two halves
    d = smin(d, ellipsoid(x, line + 0.48 * ll, z - (zm - 0.001), 0.68 * MW, 0.54 * ll, 0.0115), 0.007);
    d = carve(d, ellipsoid(x, line, z - (zm + 0.0135), MW + 0.002, 0.0026, 0.0075), 0.004);
    d = carve(d, ellipsoid(x, y - (s.mouth - ll - 0.0075), z - (zm + 0.009), 0.02, 0.006, 0.009), 0.012); // the hollow under the lower lip, barely there

    const rx = ax - ear, ry = y - 0.2, rz = z - EAR_Z; // ears, close to the head
    d = smin(d, ellipsoid(rx + 0.4 * rz, ry, rz, 0.0105, 0.032, 0.019), 0.008);
    return carve(d, ellipsoid(rx - 0.011 + 0.4 * rz, ry + 0.003, rz - 0.003, 0.007, 0.019, 0.0105), 0.007);
  };
  return { field, ze, zr, ear };
}

/** Her skull without a face, for hair to lie on. */
const herDome = (x, y, z) => smin(herCranium(x, y, z), ellipsoid(x, y - 0.172, z - 0.024, 0.096, 0.11, 0.108), 0.06);
/** What her hair leaves clear, below zero where it may grow. On the forehead: under a hairline that is highest at the parting (`line`),
    sweeps down over the temples, and is never quite a ruled line. At the side: it comes down in front of the ear only as far as the
    ear's top, lies over that, and goes down again behind the ear: the ear and its lobe show. */
const herClear = (x, y, z, line) => max(y - line + 4.2 * x * x + 0.002 * noise(x * 60, y * 20, 3.7),
  0.034 + 0.7 * max(y - 0.225, 0) - 0.064 * smooth(0.229, 0.206, y) - 0.1 * max(0.206 - y, 0) - z);
/** How deep her hair is: most at the crown and behind, least at the sides, so that from the front it is hardly wider than her face. */
const herFull = (x, y, z) => 0.0075 + 0.0105 * smooth(0.27, 0.36, y) + 0.006 * smooth(0.02, -0.08, z) + 0.003 * smooth(0.2, 0.214, y) * smooth(0.25, 0.232, y) * smooth(0.03, 0.01, z);
/** A cap of her hair, combed by `comb` from a parting at x = `part`. Where it begins on the forehead and the temple it has no depth at
    all, only paint, and it is full three fingers in: nothing stands off the face and nothing overhangs it. It lies in broad locks, so the
    light on it is a band that follows the strands and not one round spot. The parting is a shallow valley with a line of scalp at the
    bottom of it. */
function herCap(x, y, z, line, nape, comb, part = 0) {
  const c = herClear(x, y, z, line), lie = smooth(0, 0.045, c), near = abs(x - part), top = smooth(-0.07, -0.02, z);
  const deep = 0.0008 + (herFull(x, y, z) * (1 - 0.28 * top * smooth(0.018, 0, near)) + 0.0016 * cos(0.5 * comb(x, y, z) + 1) - 0.0008) * lie;
  const d = smax(carve(herDome(x, y, z) - deep, c, 0.004), nape - y, 0.02);
  return carve(d, near - 0.0014 * smooth(-0.045, -0.015, z), 0.0015);
}
/** Strands from a parting at x = `part`, down over the temples and back to a knot on the nape at height `ky`: each lies in a plane
    through a line that leaves the knot outwards, down and back. Seen from the front they fall away from the parting. */
const drawn = (ky, kz, part = 0) => (x, y, z) => {
  const ry = y - ky, rz = z - kz, ax = abs(x - part * smooth(0.24, 0.32, y));
  return 9 * atan2((0.9 * rz - 0.6 * ry) / 1.082, -(1.17 * ax + 0.9 * ry + 0.6 * rz) / 1.593);
};

const KNOT = [-0.02, 0.106, -0.114];
/** Each style is [form, comb, the height of its hairline at the parting, where the parting is]. */
const HER_HAIR = {
  // parted in the middle and drawn back, close to the head, into a full knot that sits against the nape: from the front a little of it shows past the neck
  bun: [(x, y, z) => smin(herCap(x, y, z, 0.321, 0.1, drawn(0.1, -0.12)), coil(x, y, z, KNOT, 0.42, 0.8)[0], 0.024),
    (x, y, z) => { const [d, a] = coil(x, y, z, KNOT, 0.42, 0.8); return d < 0.004 ? a : drawn(0.1, -0.12)(x, y, z); }, 0.321, 0],
  // parted a little to her left, lower on the forehead, and drawn back to the nape where her braid begins (the braid itself lies on the body)
  braid: [(x, y, z) => smin(herCap(x, y, z, 0.313, 0.1, drawn(0.11, -0.12, 0.02), 0.02), ellipsoid(x + 0.028, y - (0.09 + HER.all.sink), z + 0.114, 0.04, 0.036, 0.03), 0.03), drawn(0.11, -0.12, 0.02), 0.313, 0.02],
};

/** Her glasses: lenses wider than they are tall, large enough for the whole eye with the lid clear under the upper rim and the brow clear above it,
    also from across a desk, where a rim is seen a little lower than it is.
    They stand off her face (a rim that touches skin is painted in beads). The arms go back along her hair to the top of the ear:
    `mid` and `tip` are how far out the hair is half way there and at the ear. */
function herFrames(x, y, z, s, ze, zr, mid, tip) {
  const ax = abs(x), [hx, hy] = s.eye, cx = ax - hx - 0.001, cy = y - hy, zf = (a) => ze + 0.0145 - 0.22 * max(a - hx, 0);
  const qx = abs(cx) - 0.0125, qy = abs(cy) - 0.005, rim = abs(len(max(qx, 0), max(qy, 0)) + min(max(qx, qy), 0) - 0.0185);
  let d = len(rim, z - zf(ax)) - 0.0035;
  d = min(d, capsule(ax, y, z, 0, hy + 0.0035, zr + 0.0125, hx - 0.03, hy + 0.0015, zf(hx - 0.03), 0.003));
  // an arm is a ridge half sunk into her temple and her hair: a rod that stood clear would be too fine for the mesh away from her face
  d = min(d, capsule(ax, y, z, hx + 0.032, hy + 0.004, zf(hx + 0.032), mid + 0.001, hy + 0.006, (ze - 0.01) / 2, 0.0036));
  return min(d, capsule(ax, y, z, mid + 0.001, hy + 0.006, (ze - 0.01) / 2, tip, hy + 0.008, -0.014, 0.0036));
}
/** Her earrings, on the lobe: a stud, or a stud with a bell under it that has a flat lower rim (a jhumka). */
function herEarrings(x, y, z, kind, ear) {
  const ax = abs(x) - ear - 0.002, ez = z - EAR_Z - 0.006, d = sphere(ax, y - 0.17, ez, kind === "jhumka" ? 0.0062 : 0.0092);
  if (kind !== "jhumka") return d;
  const bell = smax(ellipsoid(ax, y - 0.143, ez, 0.0135, 0.019, 0.0135), 0.139 - y, 0.003);
  return smin(d, bell, 0.004);
}

function makeHers(name, spec) {
  const s = { ...HER.all, ...HER[spec.her], ...spec }, { field, ze, zr, ear } = herSkull(s), [form, comb, line, part] = HER_HAIR[s.hair], sink = s.sink, hy = s.eye[1];
  /** How far out her head and hair come at a height and a depth. */
  const out = (y, z) => { let a = 0, b = 0.2; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (min(field(m, y, z), form(m, y, z)) < 0) a = m; else b = m; } return a; };
  const mid = s.glasses ? out(hy + 0.006, (ze - 0.01) / 2) : 0, tip = s.glasses ? out(hy + 0.008, -0.014) : 0;
  // finer where it is looked at: the face, as on his; a strip along the parting, only across it, for the line of scalp to be a line; and, for rims as thin as hers, the eyes
  const k = s.size, at = (x, y, z) => [x * k, (y - sink) * k, z * k];
  // (a box that is inside out along an axis leaves that axis alone; `ease` is how soon the grid is coarse again outside a box)
  const fine = [{ min: at(-0.09, s.mouth - s.lipLow - 0.006, 0.07), max: at(0.09, hy + 0.04, 0.2), cell: s.near ? 0.0052 : 0.006, ease: 2 },
    { min: [(part - 0.006) * k, 9, 9], max: [(part + 0.006) * k, -9, -9], cell: 0.0036, ease: 1 }];
  if (s.glasses) fine.push({ min: at(-0.088, hy - 0.028, ze + 0.002), max: at(0.088, hy + 0.0275, ze + 0.019), cell: 0.004, ease: 1.5 });
  return {
    name,
    min: [-0.2, -0.26, -0.26],
    max: [0.2, 0.5, 0.2],
    cell: s.glasses ? 0.0094 : s.near ? 0.0085 : 0.0095, // what her glasses cost is saved on the back of her head
    fine,
    mats: ["skin", "hair", "frames", "gold"],
    parts(x0, y0, z0, out) {
      const x = x0 / k, y = y0 / k + sink, z = z0 / k, press = 0.0014 * noise(x0 * 13, y0 * 13 + 5, z0 * 13); // pressed by fingers, never quite even
      // under her hair the skin is set a little in, by as much as the hair has come in from its edge (and not at all in the parting, where it shows):
      // the mesh keeps only how far outside a paint each corner is, so without this the line between hair and skin would run from corner to corner
      const under = min(0.8 * max(herClear(x, y, z, line), 0), 0.004) * smooth(0.0014, 0.005, abs(x - part));
      out[0] = k * (field(x, y, z) + under) + press;
      out[1] = k * form(x, y, z) + press;
      out[2] = s.glasses ? k * herFrames(x, y, z, s, ze, zr, mid, tip) : 1;
      out[3] = s.earrings ? k * herEarrings(x, y, z, s.earrings, ear) : 1;
      return out;
    },
    join: (o) => smin(smin(smin(o[0], o[1], 0.006), o[2], 0.0015), o[3], 0.003),
    extra(x, y0, z) {
      const a = comb(x / k, y0 / k + sink, z / k);
      return [0, 0.5 + 0.5 * cos(a), 0.5 + 0.5 * sin(a)];
    },
  };
}

const BUILD = { jaw: 1, chin: 1, corner: 1, cheek: 1, brow: 0.5, nose: 1, lips: 1, eye: 1, age: 0, lids: true, neck: 0.049 };

/** A head recipe. `s` is { hair, glasses?, beard?, moustache?, earrings?, thin?, near?, ...BUILD }; `near` is for people seen close.
    With `her` (a name in landmarks.json's `hers`) it is one of the softer women's heads instead: { her, hair, glasses?, earrings?, near? }. */
export function makeHead(name, spec) {
  if (spec.her) return makeHers(name, spec);
  const s = { ...BUILD, ...spec }, skull = skullOf(s), [form, comb] = HAIR[s.hair];
  const ze = front(s, EX, EY), zn = front(s, 0, 0.228), zm = front(s, 0, F.mouth);
  const cell = s.near ? 0.0085 : 0.0095;
  return {
    name,
    min: [-0.2, -0.26, -0.26],
    max: [0.2, 0.5, 0.2],
    cell,
    fine: [{ min: [-0.08, 0.098, 0.075], max: [0.08, 0.258, 0.2], cell: s.near ? 0.0052 : 0.006 }],
    mats: ["skin", "hair", "frames", "gold"],
    parts(x, y, z, out) {
      const k = 0.0014 * noise(x * 13, y * 13 + 5, z * 13); // pressed by fingers, never quite even
      const skin = skull(x, y, z);
      out[0] = skin + k;
      out[1] = min(form(x, y, z, s), whiskers(x, y, z, skin, s, zm)) + k;
      out[2] = s.glasses ? frames(x, y, z, s.glasses, ze, zn) : 1;
      out[3] = s.earrings ? earrings(x, y, z, s.earrings) : 1;
      return out;
    },
    join: (o) => smin(smin(smin(o[0], o[1], 0.006), o[2], 0.0015), o[3], 0.003),
    /** [unused, then the comb angle as a cosine and a sine, so the shader can paint strands across any seam; both a half where hair is not combed] */
    extra(x, y, z) {
      if (!comb) return [0, 0.5, 0.5];
      const a = comb(x, y, z);
      return [0, 0.5 + 0.5 * cos(a), 0.5 + 0.5 * sin(a)];
    },
  };
}
