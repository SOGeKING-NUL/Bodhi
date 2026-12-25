// A small kit for sculpting with signed distance fields. Everything works on plain numbers, so a recipe is
// ordinary code: call primitives, join them with smin, and move the point first to bend, twist or turn a form.
// Distances are in metres. The ellipsoid is a close approximation; the mesher snaps vertices onto the surface anyway.

const { sqrt, abs, max, min, cos, sin } = Math;
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const len = (x, y, z = 0) => sqrt(x * x + y * y + z * z);

// ---- primitives (the point is already relative to the form's centre) ----

export const sphere = (x, y, z, r) => len(x, y, z) - r;

export function ellipsoid(x, y, z, rx, ry, rz) {
  const k0 = len(x / rx, y / ry, z / rz);
  if (k0 < 1e-6) return -min(rx, ry, rz);
  const k1 = len(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return (k0 * (k0 - 1)) / k1;
}

/** A box with half sizes h and rounded edges of radius r. */
export function box(x, y, z, hx, hy, hz, r = 0) {
  const qx = abs(x) - hx + r, qy = abs(y) - hy + r, qz = abs(z) - hz + r;
  return len(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - r;
}

/** A ring lying flat (round the y axis): R to the middle of the tube, r the tube. */
export const torus = (x, y, z, R, r) => len(len(x, z) - R, y) - r;

/** A rod from a to b with round ends. */
export function capsule(x, y, z, ax, ay, az, bx, by, bz, r) {
  const px = x - ax, py = y - ay, pz = z - az, dx = bx - ax, dy = by - ay, dz = bz - az;
  const h = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz));
  return len(px - dx * h, py - dy * h, pz - dz * h) - r;
}

/** A rod from a (radius r1) to b (radius r2): limbs, fingers, a nose. */
export function roundCone(x, y, z, ax, ay, az, bx, by, bz, r1, r2) {
  const bax = bx - ax, bay = by - ay, baz = bz - az;
  const l2 = bax * bax + bay * bay + baz * baz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  const pax = x - ax, pay = y - ay, paz = z - az;
  const yy = pax * bax + pay * bay + paz * baz, zz = yy - l2;
  const cx = pax * l2 - bax * yy, cy = pay * l2 - bay * yy, cz = paz * l2 - baz * yy;
  const x2 = cx * cx + cy * cy + cz * cz, y2 = yy * yy * l2, z2 = zz * zz * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(zz) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(yy) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1;
  return (sqrt(x2 * a2 * il2) + yy * rr) * il2 - r1;
}

// ---- joins: k is how wide the blend is, in metres ----

export function smin(a, b, k) {
  if (k <= 0) return min(a, b);
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - h * h * h * k * (1 / 6);
}
export const smax = (a, b, k) => -smin(-a, -b, k);
/** a with b carved out of it. */
export const carve = (a, b, k) => smax(a, -b, k);
/** Only the part of a that lies inside b. */
export const within = (a, b, k) => smax(a, b, k);
/** A skin of thickness t over a form. */
export const shell = (d, t) => abs(d) - t;

// ---- moving the point before a primitive sees it ----

/** Turn in a plane: returns the two coordinates turned by angle a. */
export function turn(u, v, a) { const c = cos(a), s = sin(a); return [c * u - s * v, s * u + c * v]; }
/** Twist round the y axis, k radians per metre of height. */
export function twistY(x, y, z, k) { const [tx, tz] = turn(x, z, k * y); return [tx, y, tz]; }
/** Bend a form that stands along y towards +x, k radians per metre. */
export function bendXY(x, y, z, k) { const [bx, by] = turn(x, y, k * y); return [bx, by, z]; }

/** Smooth, repeatable noise for unevenness: -1 to 1, about one bump per unit. */
export function noise(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const h = (i, j, k) => { const s = sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
  const a = mix(mix(h(ix, iy, iz), h(ix + 1, iy, iz), u), mix(h(ix, iy + 1, iz), h(ix + 1, iy + 1, iz), u), v);
  const b = mix(mix(h(ix, iy, iz + 1), h(ix + 1, iy, iz + 1), u), mix(h(ix, iy + 1, iz + 1), h(ix + 1, iy + 1, iz + 1), u), v);
  return mix(a, b, w);
}
