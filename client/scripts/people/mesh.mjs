// Turns a sculpt (a signed distance field) into a painted mesh.
// Surface nets give one vertex per cell the surface passes through; each vertex is then pushed onto the surface,
// takes its normal from the field's gradient, and is given its paint: how far it is from each material, how
// shut in it is (ambient occlusion, sampled from the field), and up to three pattern weights.
//
// A recipe is { name, min, max, cell, fine?, mats, parts(x,y,z,out), join(out), extra?(x,y,z,n), shade?(x,y,z) }:
//   parts  fills out[0..3] with the distance to each material's own form
//   join   blends those into the one distance that is sculpted
//   fine   boxes { min, max, cell, ease? } where the grid is finer (a face, a hand); see `axis`
//   extra  returns three numbers from 0 to 1, baked per vertex for the shader (a border, a comb direction ...)
//   shade  a wider field used only for occlusion (the body under the head, the head over the shoulders)

import { gunzipSync, gzipSync } from "node:zlib";

const { sqrt, abs, max, min, round } = Math;
/** A material's distance is stored over this many metres; past it the material is simply "not here". */
export const RANGE = 0.04;

/** The grid lines along one axis: `cell` apart, closing to a box's own cell inside it and easing back over a few steps (four, or the box's `ease`). */
function axis(a, lo, hi, cell, fine) {
  const want = (t) => {
    let c = cell;
    for (const f of fine) {
      const out = max(f.min[a] - t, t - f.max[a], 0); // how far outside the box, along this axis only
      c = min(c, f.cell + (cell - f.cell) * min(1, out / (cell * (f.ease ?? 4))));
    }
    return c;
  };
  const at = [lo];
  while (at[at.length - 1] < hi) at.push(at[at.length - 1] + want(at[at.length - 1]));
  return Float64Array.from(at);
}

function nets(f, lo, hi, cell, fine) {
  const G = [0, 1, 2].map((a) => axis(a, lo[a], hi[a], cell, fine));
  const [nx, ny, nz] = G.map((g) => g.length), at = (i, j, k) => i + nx * (j + ny * k);
  const v = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[at(i, j, k)] = f(G[0][i], G[1][j], G[2][k]);

  const cx = nx - 1, cy = ny - 1, cellAt = (i, j, k) => i + cx * (j + cy * k);
  const owner = new Int32Array(cx * cy * (nz - 1)).fill(-1);
  const pos = [], size = [];
  const C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const d = new Float64Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let inside = 0;
    for (let c = 0; c < 8; c++) { d[c] = v[at(i + C[c][0], j + C[c][1], k + C[c][2])]; if (d[c] < 0) inside++; }
    if (inside === 0 || inside === 8) continue;
    let sx = 0, sy = 0, sz = 0, cuts = 0;
    for (const [a, b] of E) {
      if ((d[a] < 0) === (d[b] < 0)) continue;
      const t = d[a] / (d[a] - d[b]);
      sx += C[a][0] + (C[b][0] - C[a][0]) * t; sy += C[a][1] + (C[b][1] - C[a][1]) * t; sz += C[a][2] + (C[b][2] - C[a][2]) * t;
      cuts++;
    }
    owner[cellAt(i, j, k)] = pos.length / 3;
    const w = [G[0][i + 1] - G[0][i], G[1][j + 1] - G[1][j], G[2][k + 1] - G[2][k]];
    pos.push(G[0][i] + (sx / cuts) * w[0], G[1][j] + (sy / cuts) * w[1], G[2][k] + (sz / cuts) * w[2]);
    size.push(min(w[0], w[1], w[2]));
  }

  // every grid edge the surface crosses is shared by four cells: join their vertices into a quad
  const quads = [];
  const AROUND = [[[0, 0, 0], [0, -1, 0], [0, -1, -1], [0, 0, -1]], [[0, 0, 0], [0, 0, -1], [-1, 0, -1], [-1, 0, 0]], [[0, 0, 0], [-1, 0, 0], [-1, -1, 0], [0, -1, 0]]];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const here = v[at(i, j, k)] < 0;
    for (let a = 0; a < 3; a++) {
      const there = v[at(i + (a === 0 ? 1 : 0), j + (a === 1 ? 1 : 0), k + (a === 2 ? 1 : 0))] < 0;
      if (here === there) continue;
      const q = AROUND[a].map(([di, dj, dk]) => owner[cellAt(i + di, j + dj, k + dk)]);
      if (q.every((x) => x >= 0)) quads.push(q);
    }
  }
  return { pos: Float64Array.from(pos), size, quads };
}

/** Twelve directions spread over the half-space round +z, for the occlusion rays. */
const RAYS = Array.from({ length: 12 }, (_, i) => {
  const z = 1 - (i + 0.5) / 12 * 0.92, r = sqrt(1 - z * z), a = i * 2.39996;
  return [r * Math.cos(a), r * Math.sin(a), z];
});
const REACH = [0.014, 0.045, 0.11];

/** How open a point is, 0 (shut in) to 1 (open): the field is asked how much room there is along each ray. */
function openness(f, x, y, z, nx, ny, nz) {
  // a frame round the normal
  const ax = abs(nx) < 0.8 ? 1 : 0, ay = ax ? 0 : 1;
  let tx = ay * nz, ty = -ax * nz, tz = ax * ny - ay * nx;
  const tl = sqrt(tx * tx + ty * ty + tz * tz); tx /= tl; ty /= tl; tz /= tl;
  const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
  let open = 0, total = 0;
  for (const [u, w, h] of RAYS) {
    const dx = tx * u + bx * w + nx * h, dy = ty * u + by * w + ny * h, dz = tz * u + bz * w + nz * h;
    for (let s = 0; s < REACH.length; s++) {
      const r = REACH[s], wgt = h / (1 + s);
      open += wgt * min(1, max(0, f(x + dx * r, y + dy * r, z + dz * r) / (r * h)));
      total += wgt;
    }
  }
  return open / total;
}

/* The file. Everything is a plane of bytes, one value per vertex (or per quad), each stored as the change from the one
   before it, and the whole is gzipped: neighbours on the grid are neighbours in the file, so the changes are small and
   pack to about a third of the plain numbers. Planes, in order:
     per vertex  x, y, z as 16 bits (low bytes, then high bytes) in steps of `step` from `min`; the paint (8)
     per quad    its first corner, then the other three measured from the first, as 16 bits (low, high)
   A quad a b c d is two triangles, a b c and a c d, wound to face outwards. Normals are not stored: the browser
   works them out from the triangles, which costs it a few milliseconds and saves a fifth of the file. */
const PLANES = 6 + 8;

function pack(P, paint, quads) {
  const count = P.length / 3, out = Buffer.alloc(count * PLANES + quads.length * 8);
  let o = 0;
  const plane16 = (n, get) => {
    let was = 0;
    for (let i = 0; i < n; i++) { const now = get(i), d = (now - was) & 65535; out[o + i] = d & 255; out[o + n + i] = d >> 8; was = now; }
    o += n * 2;
  };
  const plane8 = (get) => { let was = 0; for (let i = 0; i < count; i++) { const now = get(i); out[o + i] = (now - was) & 255; was = now; } o += count; };
  for (let k = 0; k < 3; k++) plane16(count, (i) => P[i * 3 + k]);
  for (let k = 0; k < 8; k++) plane8((i) => paint[i * 8 + k]);
  plane16(quads.length, (i) => quads[i][0]);
  // the other corners are stored plain: the same few offsets come round again and again
  for (let k = 1; k < 4; k++) { const n = quads.length; for (let i = 0; i < n; i++) { const d = (quads[i][k] - quads[i][0]) & 65535; out[o + i] = d & 255; out[o + n + i] = d >> 8; } o += n * 2; }
  return gzipSync(out, { level: 9 });
}

/** Reads a file back: what the browser does in load.ts, kept here for the self-check. */
export function unpack(bytes, { verts, quads, min: lo, step }) {
  const raw = gunzipSync(bytes), pos = new Float32Array(verts * 3), paint = new Uint8Array(verts * 8), idx = new Uint16Array(quads * 6);
  let o = 0;
  const plane16 = (n, put) => { let v = 0; for (let i = 0; i < n; i++) { v = (v + raw[o + i] + (raw[o + n + i] << 8)) & 65535; put(i, v); } o += n * 2; };
  const plane8 = (put) => { let v = 0; for (let i = 0; i < verts; i++) { v = (v + raw[o + i]) & 255; put(i, v); } o += verts; };
  for (let k = 0; k < 3; k++) plane16(verts, (i, v) => { pos[i * 3 + k] = lo[k] + v * step; });
  for (let k = 0; k < 8; k++) plane8((i, v) => { paint[i * 8 + k] = v; });
  const first = new Uint16Array(quads);
  plane16(quads, (i, v) => { first[i] = v; idx[i * 6] = idx[i * 6 + 3] = v; });
  for (const at of [[1], [2, 4], [5]]) { for (let i = 0; i < quads; i++) { const v = (first[i] + raw[o + i] + (raw[o + quads + i] << 8)) & 65535; for (const a of at) idx[i * 6 + a] = v; } o += quads * 2; }
  return { pos, paint, idx };
}

export function bake(recipe) {
  const t0 = Date.now();
  const out = new Float64Array(4);
  const f = (x, y, z) => recipe.join(recipe.parts(x, y, z, out));
  const shade = recipe.shade ? (x, y, z) => min(f(x, y, z), recipe.shade(x, y, z)) : f;
  const { cell } = recipe, fine = recipe.fine ?? [];
  const { pos, size, quads } = nets(f, recipe.min, recipe.max, cell, fine);
  const count = pos.length / 3;
  if (count > 65536) throw new Error(`${recipe.name}: ${count} vertices, and a file holds 65536`);
  const nrm = new Float64Array(count * 3), paint = new Uint8Array(count * 8);
  const grad = (x, y, z, e) => [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)];
  const byte = (x) => round(255 * min(1, max(0, x)));

  for (let i = 0; i < count; i++) {
    let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    const x0 = x, y0 = y, z0 = z, own = size[i], h = own * 0.45;
    for (let it = 0; it < 4; it++) {
      const d = f(x, y, z), [gx, gy, gz] = grad(x, y, z, h), g2 = (gx * gx + gy * gy + gz * gz) / (4 * h * h);
      if (g2 < 1e-9) break;
      const s = d / g2 / (2 * h);
      x -= gx * s; y -= gy * s; z -= gz * s;
    }
    // a vertex stays near its own cell, or thin forms fold over themselves
    const far = max(abs(x - x0), abs(y - y0), abs(z - z0)) / own;
    if (far > 1) { x = x0 + (x - x0) / far; y = y0 + (y - y0) / far; z = z0 + (z - z0) / far; }
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;

    const e = recipe.soft ?? own * 0.6;
    let [nx, ny, nz] = grad(x, y, z, e);
    const nl = sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    nrm[i * 3] = nx; nrm[i * 3 + 1] = ny; nrm[i * 3 + 2] = nz;

    recipe.parts(x, y, z, out);
    for (let m = 0; m < 4; m++) paint[i * 8 + m] = byte(out[m] / RANGE);
    paint[i * 8 + 4] = byte(openness(shade, x, y, z, nx, ny, nz));
    const more = recipe.extra ? recipe.extra(x, y, z, [nx, ny, nz]) : [0, 0, 0];
    for (let m = 0; m < 3; m++) paint[i * 8 + 5 + m] = byte(more[m]);
  }

  // each quad is turned so that it faces the way the field grows and is cut along its shorter diagonal (a to c)
  const p = (i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const turned = quads.map((q) => {
    const [pa, pb, pc, pd] = q.map(p), u = sub(pc, pa), w = sub(pd, pb);
    const fn = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const vn = [0, 1, 2].map((k) => q.reduce((s, i) => s + nrm[i * 3 + k], 0));
    let [a, b, c, d] = dot(fn, vn) >= 0 ? q : [q[0], q[3], q[2], q[1]];
    if (dot(u, u) > dot(w, w)) [a, b, c, d] = [b, c, d, a];
    return [a, b, c, d];
  });

  // positions are kept in steps of a thirty-second of the finest cell, far finer than the eye can tell
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < count; i++) for (let k = 0; k < 3; k++) { lo[k] = min(lo[k], pos[i * 3 + k]); hi[k] = max(hi[k], pos[i * 3 + k]); }
  const step = max(min(cell, ...fine.map((b) => b.cell)) / 32, max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 65535);
  const P = new Uint16Array(count * 3);
  for (let i = 0; i < count * 3; i++) P[i] = round((pos[i] - lo[i % 3]) / step);
  const bytes = pack(P, paint, turned);
  const r5 = (a) => a.map((x) => +x.toFixed(5));
  return {
    bytes,
    entry: { file: recipe.name + ".bin", bytes: bytes.length, verts: count, quads: turned.length, min: r5(lo), max: r5(hi), step: +step.toFixed(7), mats: recipe.mats, range: RANGE },
    ms: Date.now() - t0,
  };
}
