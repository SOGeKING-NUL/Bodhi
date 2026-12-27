// Two heads for the whole cast, so that they are a family: a man's (first below) and a woman's ("her head"), with the
// build, the age, the hair and what is worn on the face changed per person. They are different skulls, not one head in
// two wigs: his has a heavy brow, a broad square jaw, a bigger nose and a thick neck; hers is described where it begins.
// An adult's head, not a doll's: eyes at mid-height under a brow ridge, lids that lie over the eye, a nose with a
// bridge, two lips, cheekbones and a jaw. The neck joint is the origin, so the head can turn, tilt and nod on it.
// Only colour is painted at runtime (iris, lash line, brows, lips); where it goes is in landmarks.json.

import { readFileSync } from "node:fs";
import { capsule, carve, ellipsoid, len, noise, roundCone, smax, smin, smooth, sphere } from "./sdf.mjs";
import { STYLES } from "./hair.mjs";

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
    d = carve(d, K * ellipsoid(ex + 0.002, ey - 0.001, ez - 0.018, 0.039, 0.023, 0.026), 0.02); // the socket under the brow
    d = smin(d, K * ellipsoid(ex, ey, ez + 0.022, 0.03, 0.0185, 0.022), 0.006); // the eye, shut in its lids
    const above = K * (ey - 0.0088 + 12.5 * ex * ex); // the upper lid lies over it and stops at the lash line
    d = smin(d, smax(K * ellipsoid(ex, ey, ez + 0.022, 0.0325, 0.021, 0.0248), -above, 0.003), 0.002);
    d = smin(d, K * ellipsoid(ex, ey + 0.0135 + 0.002 * old, ez + 0.0125, 0.024, 0.005 + 0.003 * old, 0.009), 0.014); // the lower lid, a soft roll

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
/** A coil of hair (a flattened ring with a knot in the middle), leaning back by `tip`. Returns the distance and the angle along the coil. */
function coil(x, y, z, [cx, cy, cz], tip, size) {
  const by = y - cy, bz = z - cz, c = cos(tip), s = sin(tip), px = x - cx, py = c * by - s * bz, pz = (s * by + c * bz) / 0.82;
  const ring = len(px, py) - 0.05 * size, twist = 2 * atan2(py, px) + 2 * atan2(pz, ring);
  const d = smin((len(ring, pz) - 0.041 * size) * 0.82 - 0.003 * size * cos(4 * twist), ellipsoid(px, py, pz * 0.82 + 0.02 * size, 0.04 * size, 0.04 * size, 0.03 * size), 0.02 * size);
  return [d, twist];
}
const parting = (x, y, z, at) => capsule(x, y, z, at, 0.395, 0.125, at, 0.405, -0.04, 0.007);
/** Strands that fall: across the crown from a parting, and straight down the sides and the back. */
const fallen = (x, y, z) => 64 * z + 24 * x;
/** Strands that run from the forehead back over the crown. */
const swept = (x, y, z) => 70 * x + 26 * z;

/** Each style is [form(x, y, z), comb(x, y, z) or null]. The comb gives an angle that stays the same along a strand. */
const HAIR = {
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
    d -= 0.011 * noise(x * 46 + 1.5, y * 46, z * 46) + 0.002 * noise(x * 76, y * 76 + 4, z * 76); // no finer than the grid can hold, or their outline is torn
    return carve(d, clear(x, y, z, 0.318, 0.01), 0.012);
  }, null],
};

/** Hair on the face, in the hair's paint. `skin` is the distance to the skull at the point. */
function whiskers(x, y, z, skin, s, zm) {
  let d = 1;
  if (s.beard) {
    // along the jaw and over the chin, up to the ears, with the mouth left clear
    const on = smax(smax(smax(skin - 0.009, y - 0.168 + 0.5 * max(z, 0), 0.02), -(z + 0.03), 0.02), 0.05 - y - 0.25 * z, 0.012);
    d = min(d, carve(carve(on, ellipsoid(x, y - (F.mouth + 0.012), z - (zm + 0.01), 0.03, 0.019, 0.04), 0.012), ellipsoid(abs(x) - 0.14, y - 0.2, z + 0.012, 0.034, 0.048, 0.034), 0.01)); // and it stops in front of the ear: on the lobe it is only a crumb
  }
  if (s.moustache) d = min(d, ellipsoid(abs(x) - 0.014, y - (F.mouth + 0.02) + 0.25 * abs(x), z - (zm + 0.006), 0.021, 0.0075, 0.011));
  return d;
}

/** Frames: two rims, a bridge, and arms back to the ears. Thick, as clay must be. */
function frames(x, y, z, ze, zn, side) {
  const ax = abs(x), cx = ax - 0.052, cy = y - (EY - 0.001), zf = ze + 0.012 - 0.35 * max(ax - 0.05, 0);
  const qx = abs(cx) - 0.0205, qy = abs(cy) - 0.011, rim = abs(len(max(qx, 0), max(qy, 0)) + min(max(qx, qy), 0) - 0.007);
  let d = len(rim, z - zf) - 0.0036;
  d = smin(d, capsule(ax, y, z, 0, EY + 0.008, zn + 0.011, 0.025, EY + 0.006, ze + 0.012, 0.0033), 0.002);
  // the arms lie along the side of his head, from the rim back to the ear, through the points in `side`
  for (let i = 0; i < side.length - 1; i++) d = smin(d, capsule(ax, y, z, ...side[i], ...side[i + 1], 0.0036), 0.002);
  return d;
}

// ---------- her head ----------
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

/** How far out the side of her bare skull is at a height and a depth: where an ear sits. */
function herSide(s, y, z, of) {
  let a = 0, b = 0.2;
  for (let i = 0; i < 28; i++) { const m = (a + b) / 2; if (of(m, y, z, s) < 0) a = m; else b = m; }
  return a;
}

/** Strands from a parting at x = `part`, down over the temples and back to a knot on the nape at height `ky`: each lies in a plane
    through a line that leaves the knot outwards, down and back. Seen from the front they fall away from the parting. */
const drawn = (ky, kz, part = 0) => (x, y, z) => {
  const ry = y - ky, rz = z - kz, ax = abs(x - part * smooth(0.24, 0.32, y));
  return 9 * atan2((0.9 * rz - 0.6 * ry) / 1.082, -(1.17 * ax + 0.9 * ry + 0.6 * rz) / 1.593);
};

/** Her glasses: lenses wider than they are tall, large enough for the whole eye with the lid clear under the upper rim and the brow clear above it,
    also from across a desk, where a rim is seen a little lower than it is.
    They stand off her face (a rim that touches skin is painted in beads). The arms go back along her hair to the top of the ear:
    `mid` and `tip` are how far out the hair is half way there and at the ear. */
function herFrames(x, y, z, s, ze, zr, mid, tip) {
  const ax = abs(x), [hx, hy] = s.eye, cx = ax - hx - 0.001, cy = y - hy, zf = (a) => ze + 0.0145 - 0.22 * max(a - hx, 0);
  // (thin frames are rounder at the corners: nearer an oval)
  const [lw, lh, lr] = s.rim ? [0.0085, 0.003, 0.0205] : [0.0125, 0.005, 0.0185];
  const qx = abs(cx) - lw, qy = abs(cy) - lh, rim = abs(len(max(qx, 0), max(qy, 0)) + min(max(qx, qy), 0) - lr);
  const r = s.rim ?? 0.0035; // how thick a rim is: thin frames are sculpted on a finer grid (see `fine` in makeHers)
  let d = len(rim, z - zf(ax)) - r;
  d = min(d, capsule(ax, y, z, 0, hy + 0.0035, zr + 0.0125, hx - 0.03, hy + 0.0015, zf(hx - 0.03), min(r, 0.003)));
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

// ---------- her head, round 3: the kit the softer women's heads are made with ----------
// The softer head above is a woman's, but not yet lovely to look at: a blank mask, wide and flat, under a cap of hair. These are four whole
// answers to "a beautiful, calming woman" (clay, hair and paint), different in direction and not by millimetres:
// (four were made for Priya; the one chosen, B, is the base of every woman now: one egg of a face, large soft eyes, a small nose, a clear smile).
// What they share is in landmarks.json (`hers.r3`), what is each one's own under her name in `hers`, and their hair in `hers.hair`;
// the paint (face.ts) reads the same numbers. What is new in the clay, against the softer head:
//   - the jaw rises from the chin towards the ear (`rake`), so that from the side it is a line going up and not a level slab;
//   - the cheek is full in front, under the outer half of the eye (`apple`), and not out by the ear; a smile fills the cheek beside the mouth (`puff`);
//   - the lids follow two curves the paint also draws (`herLids3`), the upper highest towards the nose and the lower lowest under the outer edge of the iris;
//   - hair is hair: it leaves a window for the face that is an arch (round, or pointed like a curtain), comes down over the temples and, on some,
//     over the ears, has body, lies in locks that may wave, and has an edge with some depth where a lock lies on the temple.

/** The two edges of her lids, as heights above the middle of the eye at x (x from that middle, towards the ear). `round` is 2 for an almond, more for a rounder eye. */
function herLids3(s) {
  const at = (x, k) => abs((x - k * (1 - (x / s.eyeW) ** 2)) / s.eyeW) ** s.round;
  return [(x) => s.up * (1 - at(x, s.peak)), (x) => -s.low * (1 - at(x, s.dip))];
}
function herCranium3(x, y, z, s) {
  let d = ellipsoid(x, y - 0.252, z + 0.012, s.skull, 0.134 + s.crown, 0.148);
  d = smin(d, ellipsoid(x, y - 0.268, z + 0.054, s.skull + 0.01, 0.114 + s.crown, 0.112), 0.04);
  return smin(d, ellipsoid(x, y - 0.286, z - 0.05, 0.08, 0.058, 0.076), 0.05);
}
/** Her bare skull: the cranium, the egg of the face leaning so that its lower edge rises towards the ear, the soft corner of the jaw, a small
    round chin with the line of the jaw running into it, and the clay taken away under the jaw. */
function herBase3(x, y, z, s) {
  const ax = abs(x), wedge = 1 + s.wedge * smooth(0, 0.1, z) * smooth(0.2, 0.1, y), lean = s.rake * min(z - 0.024, 0);
  let d = smin(herCranium3(x, y, z, s), ellipsoid(x * wedge, y - s.faceY + lean, z - 0.024, s.wide, s.faceH, 0.108) / wedge, 0.06);
  d = smin(d, ellipsoid(ax - s.jaw[0], y - s.jaw[1], z - 0.012, 0.026 * s.jaw[2], 0.032 * s.jaw[2], 0.05), 0.05);
  d = smin(d, ellipsoid(x, y - (s.chin + 0.026), z - s.chinZ, s.chinW, 0.025, 0.029), 0.05);
  d = smin(d, ellipsoid(ax - s.pad[0], y - (s.chin + s.pad[1]), z - 0.05, 0.02, 0.018, 0.034), 0.04);
  d = carve(d, ellipsoid(x, y - (s.chin - 0.027) + 0.6 * lean, z - 0.016, 0.085, 0.05, 0.06), 0.038);
  return smin(d, roundCone(x, y, z, 0, s.sink - 0.01, 0, 0, 0.1, -0.004, s.neck - 0.0068, s.neck), 0.03);
}
/** Her skull with its face. `grows` is above zero where her hair is: an ear is only sculpted where it shows. */
function herSkull3(s, grows) {
  const [hx, hy] = s.eye, W = s.eyeW, MW = s.mouthW, NW = s.noseW, lu = s.lipUp, ll = s.lipLow, B = herBase3, [upper] = herLids3(s);
  const ze = front(s, hx, hy, B), zr = front(s, 0, hy + 0.011, B), zt = front(s, 0, s.nose, B), zm = front(s, 0, s.mouth, B) + s.pout, zc = front(s, 0.066, 0.18, B);
  const [apx, apy, apo, apr] = s.apple, za = front(s, apx, apy, B), px = MW + 0.01, py = s.mouth + s.lift + 0.014, zk = front(s, px, py, B);
  const ear = herSide(s, 0.2, EAR_Z, B) + 0.003, mid = (s.up - s.low) / 2, half = (s.up + s.low) / 2, [br1, br2, brUp, brTop] = s.bridge, [tr, tout] = s.tip;
  const fx = 0.046, fy = s.mouth + 0.004, zf = front(s, fx, fy, B);
  const field = (x, y, z) => {
    const ax = abs(x);
    let d = B(x, y, z, s);
    if (s.bone) d = smin(d, ellipsoid(ax - 0.066, y - 0.181, z - (zc - 0.044), 0.029, 0.027, 0.031) + 0.014 * (1 - s.bone), 0.06); // cheekbones, high and soft
    d = smin(d, ellipsoid(ax - apx, y - apy, z - (za - 0.02 * apr + apo), 0.027 * apr, 0.024 * apr, 0.02 * apr), 0.05); // the apple of the cheek, in front
    if (s.puff) d = smin(d, ellipsoid(ax - px, y - py, z - (zk - 0.018 + s.puff), 0.017, 0.02, 0.018), 0.04); // a smile fills the cheek beside the mouth
    // and under that the cheek has no hollow in it, seen from the side: `fill` brings it forward beside the mouth and never outward. Seen from the
    // front her face stays one egg that narrows from the cheekbones to a small round chin, with no corner at the height of the mouth: a wide jaw is a man's
    if (s.fill) d = smin(d, ellipsoid(ax - fx, y - fy, z - (zf - 0.02 + s.fill), 0.015, 0.026, 0.022), 0.022);

    const ex = ax - hx, ey = y - hy - s.tilt * ex, ez = z - ze;
    d = carve(d, ellipsoid(ex - 0.003, ey - mid, ez - 0.0225, W + 0.009, half + 0.013, 0.0225 + s.socket), 0.02);
    d = smin(d, ellipsoid(ex, ey - mid, ez + 0.021, W + 0.003, half + 0.0075, 0.0215), 0.006); // the eye in its lids
    // the upper lid: it thins away to nothing at the outer corner (a roll that ran on past the corner ended in a lump beside the eye)
    d = smin(d, smax(ellipsoid(ex, ey - mid, ez + 0.021, W + 0.0055, half + 0.0098 + 0.002 * s.lid, 0.0236 + 0.001 * s.lid) + 0.0045 * smooth(0.55 * W, 1.08 * W, ex), upper(ex) - ey, 0.003), 0.002);
    d = smin(d, ellipsoid(ex, ey + s.low + 0.0035, ez + 0.0125 - 0.003 * s.lower, 0.024, 0.005 + 0.002 * s.lower, 0.009), 0.014); // the lower lid: fuller when she smiles

    d = carve(d, ellipsoid(x, y - (hy + 0.013), z - (zr + 0.0165), 0.026, 0.02, 0.0165 + s.root), 0.02); // the root of the nose, between the eyes
    d = smin(d, roundCone(x, y, z, 0, brTop, zr - 0.009 + brUp, 0, s.nose + 0.008, zt + tout - 0.001, br1, br2), 0.018);
    d = smin(d, ellipsoid(x, y - (s.nose + 0.001), z - (zt + tout), tr, tr, tr + 0.0015), 0.014);
    d = smin(d, ellipsoid(ax - (NW - s.wing), y - (s.nose - 0.002), z - (zt - 0.0005), s.wing, s.wing + 0.0006, 0.009), 0.016);
    d = carve(d, sphere(ax - 0.34 * NW, y - (s.nose - 0.0115), z - (zt + 0.55 * tout), 0.0038), 0.005);

    // the mouth: the line between the lips is flat in the middle and turns up to the corners (`lift`, and `smile` is how late it turns), and the
    // lips lie along it. The lower lip is a shallow bowl, full for most of its width
    d = smin(d, ellipsoid(x, y - (s.mouth + 0.004), z - (zm - 0.031), 0.05, 0.034, 0.036), 0.035);
    const line = y - s.mouth - s.lift * min(ax / MW, 1.3) ** s.smile;
    d = smin(d, ellipsoid(ax - 0.3 * MW, line - 0.48 * lu, z - (zm + 0.001), 0.66 * MW, 0.55 * lu, 0.0105), 0.007);
    d = smin(d, ellipsoid(x, line - 0.44 * lu, z - zm, 0.013, 0.48 * lu, 0.0098), 0.006);
    d = smin(d, ellipsoid(x, line + 0.48 * ll, z - (zm - 0.001), 0.8 * MW, 0.54 * ll, 0.0115), 0.007);
    d = carve(d, ellipsoid(x, line, z - (zm + 0.0135), MW + 0.002, 0.0026 + s.part, 0.0075), 0.004);
    d = carve(d, ellipsoid(x, y - (s.mouth - ll - 0.0075), z - (zm + 0.009), 0.02, 0.006, 0.009), 0.012);

    const rx = ax - ear, ry = y - 0.2, rz = z - EAR_Z;
    const lobe = carve(ellipsoid(rx + 0.4 * rz, ry, rz, 0.0105, 0.032, 0.019), ellipsoid(rx - 0.011 + 0.4 * rz, ry + 0.003, rz - 0.003, 0.007, 0.019, 0.0105), 0.007);
    return smin(d, smax(lobe, grows(x, y, z) - 0.004, 0.008), 0.008);
  };
  return { field, ze, zr, ear };
}

/** Her hair, from a style in landmarks.json (`hers.hair`). Returns its form, its comb, where the parting is, `grows`, and the line of scalp in the parting.
    The face is seen through a window in it: an arch each side of the parting, `a` wide and `b` tall, round when `p` is high and nearer a pointed
    curtain when it is low. Below the arch the hair's edge runs down in front of the ear (`side`: how far forward it is at the height `yt`, how
    fast it comes forward above that, how far back it sweeps by `yb` (behind the ear, or over it to the lobe), and how fast it goes on back
    below that, towards the bun).
    Where it begins on the forehead it has no depth; on the temples a lock lies on the skin with an edge (`rim`). It has body (`body` at the sides,
    `top` more on the crown, `back` behind), lies in broad locks (`lock`) that may wave (`wave`, `waves`), and is gathered in a bun at `knot`. */
function herHair3(s) {
  const h = HER.hair[s.hair], { part, line } = h, [ky, kz] = h.to, own = STYLES[h.style]?.(h, coil), straight = own?.comb ?? drawn(ky, kz, part); // `style`: hair.mjs
  const dome = (x, y, z) => smin(herCranium3(x, y, z, s), ellipsoid(x, y - s.faceY, z - 0.024, s.wide, s.faceH, 0.108), 0.06);
  // a loose wave: every strand swings from side to side on its way from the parting to the knot
  // and with `vary` no two locks are quite alike, or they lie like corduroy
  const vary = h.vary ?? 0, comb = h.wave || vary ? (x, y, z) => straight(x, y, z) + (h.wave ? h.wave * sin(h.waves * (1.17 * abs(x - part) - 1.05 * (y - ky) - 0.7 * (z - kz)) + 5 * vary * noise(x * 11, y * 11 + 2, z * 11)) : 0) + vary * (noise(x * 19 + 4, y * 19, z * 19) - 0.5) : straight;
  const SCALP = h.far ? [-0.1, -0.035] : [-0.045, -0.015]; // where the line of scalp fades out, going back over the crown (`far`: it runs on further and fades slowly)
  const grows = (x, y, z) => {
    const i = x < part ? 0 : 1, a = h.a[i], b = h.b[i], p = h.p[i], u = abs(x - part) / a, w = (y - line + b) / b, [z0, rise, yt, back, yb, fall] = h.side[i];
    const arch = w < 0 ? -len(max(a * (1 - u), 0), w * b) : min(b * ((u ** p + w ** p) ** (1 / p) - 1), u > 1 ? w * b : 1);
    const side = z0 + rise * min(max(y - yt, 0), 0.03) - back * smooth(yt, yb, y) - fall * max(yb - y, 0) - z;
    return smax(arch + 0.002 * noise(x * 60, y * 20, 3.7), side, 0.02);
  };
  /** Where her hair grows, the hair as it lies before it is cut to that, and how far the point is from the parting. */
  const lie = (x, y, z) => {
    const c = grows(x, y, z), far = max(c, 0), near = abs(x - part), a = comb(x, y, z);
    // (`slim`: how much of its depth is left off at the sides from the brows down, so that from the front her hair is hardly wider than her cheeks)
    const body = (h.body + h.top * smooth(0.27, 0.36, y) + h.back * smooth(0.02, -0.08, z)) * (1 - 0.28 * smooth(-0.07, -0.02, z) * smooth(0.018, 0, near)) * (1 - (h.slim ?? 0) * smooth(0.3, 0.262, y) * smooth(0.04, 0.078, abs(x)));
    const deep = 0.0008 + h.rim * smooth(0, 0.006, far) * smooth(0.31, 0.27, y) + (body + h.lock * (0.7 * cos(5 * a + 1) + 0.5 * cos(8 * a + 0.3) + 0.3 * cos(13 * a + 2.3)) - 0.0008) * (1 - Math.exp(-far / h.ramp));
    return [c, dome(x, y, z) - deep, near];
  };
  const cap = (x, y, z) => {
    const [c, lain, near] = lie(x, y, z), d = smax(carve(lain, c, 0.004), h.nape - y, 0.02);
    // a parting in the middle shows a line of scalp; one to the side is only a valley
    return h.scalp ? carve(d, near - 0.0014 * smooth(SCALP[0], SCALP[1], z), 0.0015) : d;
  };
  // the line of scalp is skin that comes up into the parting to just under the hair's surface: a slit cut down to the skull is thinner than the mesh,
  // and the light comes through it
  const scalp = h.scalp ? (x, y, z) => {
    if (abs(x - part) > 0.004) return 1;
    const [c, lain, near] = lie(x, y, z);
    return max(near - 0.0017 * smooth(SCALP[0], SCALP[1], z), lain + 0.0015, -c);
  } : null;
  // gathered in a bun; or, with no bun, into the fullness on the nape where a braid begins (the braid itself lies on the body)
  const bun = own?.add ?? (h.bun ? (x, y, z) => coil(x, y, z, h.knot, h.tip, h.bun) : (x, y, z) => [ellipsoid(x - h.knot[0], y - h.knot[1], z - h.knot[2], 0.042, 0.038, 0.03), comb(x, y, z)]);
  return {
    part, grows, scalp,
    form: (x, y, z) => smin(cap(x, y, z), bun(x, y, z)[0], 0.024),
    comb: (x, y, z) => { const [d, a] = bun(x, y, z); return d < 0.004 ? a : comb(x, y, z); },
  };
}

function makeHers(name, spec) {
  const s = { ...HER.all, ...HER.r3, ...HER[spec.her], ...spec }, sink = s.sink, hy = s.eye[1];
  const { form, comb, part, grows, scalp } = herHair3(s), { field, ze, zr, ear } = herSkull3(s, grows);
  /** How far out her head and hair come at a height and a depth. */
  const out = (y, z) => { let a = 0, b = 0.2; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (min(field(m, y, z), form(m, y, z)) < 0) a = m; else b = m; } return a; };
  const mid = s.glasses ? out(hy + 0.006, (ze - 0.01) / 2) : 0, tip = s.glasses ? out(hy + 0.008, -0.014) : 0;
  // finer where it is looked at: the face, as on his; a strip along the parting, only across it, for the line of scalp to be a line; and, for rims as thin as hers, the eyes
  const k = s.size, at = (x, y, z) => [x * k, (y - sink) * k, z * k];
  // (a box that is inside out along an axis leaves that axis alone; `ease` is how soon the grid is coarse again outside a box)
  // the face's box goes up to the hairline and out past the ears, and the grid is finer from front to back where the
  // ears and their earrings are: a hairline, an ear and a jhumka are edges too, and on a coarse grid they are a saw, a chip and a nut
  const wide = ear + 0.016, high = max(hy + 0.04, HER.hair[s.hair].line + 0.002);
  const fine = [{ min: at(-wide, s.mouth - s.lipLow - 0.006, 0.07), max: at(wide, high, 0.2), cell: s.near ? 0.0052 : 0.006, ease: 2 },
    { min: [(part - 0.006) * k, 9, 9], max: [(part + 0.006) * k, -9, -9], cell: 0.0036, ease: 1 }];
  fine.push({ min: [9, 9, (EAR_Z - 0.024) * k], max: [-9, -9, (EAR_Z + 0.026) * k], cell: 0.006, ease: 1.5 });
  if (s.glasses) fine.push({ min: at(-0.088, hy - 0.028, ze + 0.002), max: at(0.088, hy + 0.0275, ze + 0.019), cell: s.rim ? 0.003 : 0.004, ease: 1.5 });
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
      const under = min(0.8 * max(grows(x, y, z), 0), 0.004) * smooth(0.0014, 0.005, abs(x - part));
      out[0] = k * (scalp ? min(field(x, y, z) + under, scalp(x, y, z)) : field(x, y, z) + under) + press;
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

const BUILD = { jaw: 1, chin: 1, corner: 1, cheek: 1, brow: 0.5, nose: 1, lips: 1, eye: 1, age: 0, neck: 0.049 };

/** A head recipe. A man's is { hair, glasses?, beard?, moustache?, thin?, near?, ...BUILD }; `near` is for people seen close.
    A woman's is { her, glasses?, earrings?, near? }: `her` is her name in landmarks.json's `hers`, where her measures and her hair are. */
export function makeHead(name, spec) {
  if (spec.her) return makeHers(name, spec);
  const s = { ...BUILD, ...spec }, skull = skullOf(s), [form, comb] = HAIR[s.hair];
  const ze = front(s, EX, EY), zn = front(s, 0, 0.228), zm = front(s, 0, F.mouth);
  // the hair is only a centimetre deep, and its edge, the ears and a beard have to be drawn cleanly: the grid is finer than those everywhere
  const cell = s.near && !s.glasses ? 0.007 : 0.0078, fine = [{ min: [-0.08, 0.098, 0.075], max: [0.08, 0.258, 0.2], cell: s.near ? 0.0046 : 0.0052 }];
  /** How far out the head comes at a height and a depth, for the arms of the glasses to lie on. */
  const out = (y, z) => { let a = 0, b = 0.2; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (min(skull(m, y, z), form(m, y, z, s)) < 0) a = m; else b = m; } return a + 0.0016; };
  const side = s.glasses ? [[0.079, EY + 0.006, ze + 0.002], ...[0.03, 0.05, 0.07, 0.09, ze + 0.016].map((back) => [out(EY + 0.008, ze - back), EY + 0.008, ze - back])] : null;
  if (s.glasses) fine.push({ min: [-0.084, EY - 0.026, ze - 0.002], max: [0.084, EY + 0.024, ze + 0.018], cell: 0.0035, ease: 1 }); // rims as thin as these want at least two cells to a side
  if (s.glasses) fine.push({ min: [9, EY + 0.001, 9], max: [-9, EY + 0.015, -9], cell: 0.0048, ease: 1 }); // and the arms, all the way back
  return {
    name,
    min: [-0.2, -0.26, -0.26],
    max: [0.2, 0.5, 0.2],
    cell,
    fine,
    mats: ["skin", "hair", "frames", "gold"],
    parts(x, y, z, out) {
      const k = 0.0014 * noise(x * 13, y * 13 + 5, z * 13); // pressed by fingers, never quite even
      const skin = skull(x, y, z);
      out[0] = skin + k;
      out[1] = min(form(x, y, z, s), whiskers(x, y, z, skin, s, zm)) + k;
      out[2] = s.glasses ? frames(x, y, z, ze, zn, side) : 1;
      out[3] = 1;
      return out;
    },
    join: (o) => smin(smin(smin(o[0], o[1], 0.013), o[2], 0.0015), o[3], 0.003), // his hair runs into the skin in a soft crease: a sharp one falls between the cells, and shows as teeth
    /** [unused, then the comb angle as a cosine and a sine, so the shader can paint strands across any seam; both a half where hair is not combed] */
    extra(x, y, z) {
      if (!comb) return [0, 0.5, 0.5];
      const a = comb(x, y, z);
      return [0, 0.5 + 0.5 * cos(a), 0.5 + 0.5 * sin(a)];
    },
  };
}
