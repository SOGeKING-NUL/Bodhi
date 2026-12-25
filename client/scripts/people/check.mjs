// The mesher's self-check: node scripts/people/check.mjs
// Bakes a ball, with one corner of the grid made finer, reads the file back the way the browser does, and fails if
// the mesh has a hole, a vertex off the surface or a triangle wound the wrong way.
import assert from "node:assert/strict";
import { bake, unpack } from "./mesh.mjs";
import { sphere } from "./sdf.mjs";

const R = 0.3;
const { bytes, entry } = bake({
  name: "ball", min: [-0.4, -0.4, -0.4], max: [0.4, 0.4, 0.4], cell: 0.04, fine: [{ min: [0, 0, 0], max: [0.4, 0.4, 0.4], cell: 0.02 }], mats: ["clay"],
  parts: (x, y, z, o) => { o[0] = sphere(x, y, z, R); o[1] = o[2] = o[3] = 1; return o; }, join: (o) => o[0],
});
const { pos, idx } = unpack(bytes, entry);
const at = (i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
const edges = new Map();
for (let t = 0; t < idx.length; t += 3) {
  for (let e = 0; e < 3; e++) { const a = idx[t + e], b = idx[t + ((e + 1) % 3)], key = a < b ? `${a},${b}` : `${b},${a}`; edges.set(key, (edges.get(key) ?? 0) + 1); }
  const [a, b, c] = [at(idx[t]), at(idx[t + 1]), at(idx[t + 2])], u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]);
  const fn = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  assert.ok(fn[0] * a[0] + fn[1] * a[1] + fn[2] * a[2] >= 0, "triangle faces outwards");
}
assert.ok([...edges.values()].every((n) => n === 2), "every edge is shared by exactly two triangles");
for (let i = 0; i < entry.verts; i++) {
  assert.ok(Math.abs(Math.hypot(...at(i)) - R) < 1.5e-3, "vertex on the surface");
}
console.log(`ok: ${entry.verts} vertices, ${entry.quads * 2} triangles, closed, ${bytes.length} bytes`);
