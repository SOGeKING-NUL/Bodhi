// Hair that the round 3 kit (herHair3 in head.mjs) lacks: it gathers every head of hair in a bun low on the neck. A style in landmarks.json
// (`hers.hair`) names one of these with `style`, and gets what stands in for that bun, and the comb that goes with it.
// Each is (h, coil) => { add(x, y, z) => [distance, comb angle], comb?(x, y, z) }, in the skull's own space (see `hers.note` in landmarks.json).
import { ellipsoid, roundCone, smin, smooth } from "./sdf.mjs";

const { atan2, abs, cos } = Math;
/** Her skull sits `SINK` lower on the neck joint and is `SIZE` times as large: what hangs on her shoulders is set out from the joint, in metres. */
const SINK = 0.038, SIZE = 1.08;

/** A lock: from the ear down beside the neck, then forward over the shoulder to a full, round end (a point reads as a claw). Thicker and thinner along its way, never a rod. */
function lock(x, y, z, [ax, ay, az], [bx, by, bz], [cx, cy, cz], r, phase) {
  const wave = 0.0011 * cos(y * 38 + phase);
  return smin(roundCone(x, y, z, ax, ay, az, bx, by, bz, r, 0.92 * r), roundCone(x + wave * 2, y, z, bx, by, bz, cx, cy, cz, 0.92 * r, 0.6 * r), 0.02) - wave;
}

export const STYLES = {
  /** Drawn up from all round into a full knot on top of the head. */
  top: (h, coil) => ({
    add: (x, y, z) => coil(x, y, z, h.knot, h.tip, h.bun),
    comb: (x, y, z) => 12 * atan2(z - h.knot[2], h.knot[1] - y) + 5 * x,
  }),
  /** Long and open: down the back to the shoulder blades, and three locks in front of each shoulder, each with its own end. */
  open: () => ({
    add(xs, ys, zs) {
      const x = xs * SIZE, y = (ys - SINK) * SIZE, z = zs * SIZE, ax = abs(x);
      const w = 0.126 + 0.018 * smooth(0.1, -0.2, y);
      let d = ellipsoid(x, (y + 0.02) * 0.62, z + 0.1 - 0.058 * smooth(0.12, -0.2, y), w, 0.158, 0.05)
        - 0.0032 * (cos(x * 78 + 1) + 0.6 * cos(x * 131 + 0.4)) * smooth(0.16, 0, y);
      const a = lock(ax, y, z, [0.121, 0.165, -0.032], [0.122, 0.024, 0.0], [0.109, -0.136, 0.086], 0.026, 0.5);
      const b = lock(ax, y, z, [0.108, 0.143, -0.013], [0.106, 0.013, 0.02], [0.092, -0.156, 0.11], 0.023, 2.4);
      const c = lock(ax, y, z, [0.098, 0.11, 0.0], [0.095, 0.008, 0.03], [0.08, -0.122, 0.095], 0.017, 4.1);
      d = smin(d, smin(smin(a, b, 0.009), c, 0.008), 0.024);
      return [d / SIZE, 64 * zs + 24 * xs];
    },
  }),
};
