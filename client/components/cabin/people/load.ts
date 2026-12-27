import { BufferAttribute, BufferGeometry, InterleavedBuffer, InterleavedBufferAttribute, Sphere, Vector3 } from "three";

/* Reads the meshes that scripts/people/bake.mjs writes into public/people/.
   One gzipped file per mesh, opened here rather than by the server (servers do not compress a .bin). Inside, every
   number is the change from the one before it, in planes: x, y and z (16 bits, low bytes then high), eight bytes of
   paint per vertex (four material distances, then occlusion and three pattern weights), then for each vertex the cell of the
   sculptor's grid it stands in and the quads that begin there, then the sculpt's own normals, as the change from what the
   triangles give. mesh.mjs, which writes them, has the details. (A file with no `grid` in the manifest is an older one: it
   ends in its quads, corner by corner, and has no normals of its own.) */

export type Pose = "standing" | "seated";
type V3 = [number, number, number];
export interface Entry { file: string; bytes: number; verts: number; quads: number; min: V3; max: V3; step: number; grid?: [number, number] }
export interface Baked { head: string; poses: Partial<Record<Pose, { body: string; neck: V3 }>> }
export interface Manifest { version: number; meshes: Record<string, Entry>; people: Record<string, Baked> }

const BASE = "/people/";
let manifest: Promise<Manifest> | undefined;
const meshes = new Map<string, Promise<BufferGeometry>>();

/** What three's computeVertexNormals gives, but for the length, to the last bit, in plain arithmetic: on fifteen thousand corners its vectors take several times as long.
    mesh.mjs has the same sums, and the stored normals are counted from them: change neither alone. */
function flat(at: Float32Array, index: Uint16Array) {
  const n = new Float32Array(at.length);
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3;
    const ux = at[c] - at[b], uy = at[c + 1] - at[b + 1], uz = at[c + 2] - at[b + 2], vx = at[a] - at[b], vy = at[a + 1] - at[b + 1], vz = at[a + 2] - at[b + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    n[a] += x; n[a + 1] += y; n[a + 2] += z; n[b] += x; n[b + 1] += y; n[b + 2] += z; n[c] += x; n[c + 1] += y; n[c + 2] += z;
  }
  return n;
}
/** The normals of a mesh, in place. `raw` from `o` on holds two bytes for each corner where the sculpt's own were baked: added to the triangles' normal, itself
    written as two bytes (the sphere pressed onto an octahedron and unfolded into a square), they give the true one. Without them it is the triangles'. */
function normals(n: Float32Array, raw?: Uint8Array, o = 0) {
  const { abs, max, round, sqrt } = Math, count = n.length / 3;
  for (let i = 0; i < count; i++) {
    let x = n[i * 3], y = n[i * 3 + 1], z = n[i * 3 + 2];
    if (raw) {
      const l = abs(x) + abs(y) + abs(z) || 1, u = x / l, v = y / l;
      const s = z >= 0 ? u : (1 - abs(v)) * (u < 0 ? -1 : 1), t = z >= 0 ? v : (1 - abs(u)) * (v < 0 ? -1 : 1);
      x = ((round((s + 1) * 127) + raw[o + i]) & 255) / 127 - 1; y = ((round((t + 1) * 127) + raw[o + count + i]) & 255) / 127 - 1; z = 1 - abs(x) - abs(y);
      const k = max(-z, 0); x += x < 0 ? k : -k; y += y < 0 ? k : -k;
    }
    const k = 1 / (sqrt(x * x + y * y + z * z) || 1);
    n[i * 3] = x * k; n[i * 3 + 1] = y * k; n[i * 3 + 2] = z * k;
  }
  return n;
}

/** The triangles, from the grid they were sculpted on: each vertex stands in a cell, and a quad joins the four cells round a grid edge. The byte after the
    cells says which of the three edges at a cell's own corner have a quad (digits to the base 5: 0 none, 1, 2 turned over, and 2 more if it starts one corner on). */
function corners(raw: Uint8Array, o: number, verts: number, [cx, cy]: [number, number], index: Uint16Array) {
  const cells = new Uint32Array(verts), row = cx, slab = cx * cy, code = o + verts * 2;
  for (let i = 0, c = 0; i < verts; i++) cells[i] = c += raw[o + i] + (raw[o + verts + i] << 8);
  const owner = new Uint16Array(cells[verts - 1] + 1);
  for (let i = 0; i < verts; i++) owner[cells[i]] = i;
  const round = [[-row, -row - slab, -slab], [-slab, -slab - 1, -1], [-1, -1 - row, -row]]; // the other three cells round an edge along x, y and z
  let n = 0;
  for (let i = 0; i < verts; i++) for (let e = 0, left = raw[code + i]; left; e++, left = (left - (left % 5)) / 5) {
    const t = left % 5, at = cells[i];
    if (!t) continue;
    const c = owner[at + round[e][1]];
    let a = i, b = owner[at + round[e][0]], d = owner[at + round[e][2]], z = c;
    if (t === 2 || t === 4) { const was = b; b = d; d = was; }
    if (t > 2) { const was = a; a = b; b = z; z = d; d = was; }
    index[n] = a; index[n + 1] = b; index[n + 2] = z; index[n + 3] = a; index[n + 4] = z; index[n + 5] = d; n += 6;
  }
}

const breath = () => new Promise<void>((next) => setTimeout(next));
/** In three short tasks, so that a scroll which is going on meanwhile keeps its frames. */
async function unpack(raw: Uint8Array, { verts, quads, min, max, step, grid }: Entry) {
  const at = new Float32Array(verts * 3), paint = new Uint8Array(verts * 8), index = new Uint16Array(quads * 6);
  let o = 0;
  for (let k = 0; k < 3; k++, o += verts * 2) for (let i = 0, v = 0; i < verts; i++) { v = (v + raw[o + i] + (raw[o + verts + i] << 8)) & 65535; at[i * 3 + k] = min[k] + v * step; }
  for (let k = 0; k < 8; k++, o += verts) for (let i = 0, v = 0; i < verts; i++) { v = (v + raw[o + i]) & 255; paint[i * 8 + k] = v; }
  await breath();
  if (grid) {
    corners(raw, o, verts, grid, index);
    o += verts * 3;
  } else {
    // a quad a b c d is the triangles a b c and a c d; the first corner is a running total, the others are measured from it
    for (let i = 0, a = 0; i < quads; i++) { a = (a + raw[o + i] + (raw[o + quads + i] << 8)) & 65535; index[i * 6] = index[i * 6 + 3] = a; }
    o += quads * 2;
    for (const slots of [[1], [2, 4], [5]]) {
      for (let i = 0; i < quads; i++) { const v = (index[i * 6] + raw[o + i] + (raw[o + quads + i] << 8)) & 65535; for (const s of slots) index[i * 6 + s] = v; }
      o += quads * 2;
    }
  }
  const g = new BufferGeometry(), packed = new InterleavedBuffer(paint, 8);
  g.setAttribute("position", new BufferAttribute(at, 3));
  g.setAttribute("aMat", new InterleavedBufferAttribute(packed, 4, 0, true));
  g.setAttribute("aPat", new InterleavedBufferAttribute(packed, 4, 4, true));
  g.setIndex(new BufferAttribute(index, 1));
  await breath();
  g.setAttribute("normal", new BufferAttribute(normals(flat(at, index), grid && raw, o), 3));
  const middle = new Vector3(...min).add(new Vector3(...max)).multiplyScalar(0.5);
  g.boundingSphere = new Sphere(middle, middle.distanceTo(new Vector3(...max)));
  return g;
}

/** What has been baked: every mesh and its size, and which meshes make up each person. */
export const loadManifest = () => (manifest ??= fetch(BASE + "manifest.json", { cache: "no-cache" }).then((r) => r.json() as Promise<Manifest>));

/** One mesh by name, fetched once and kept for the life of the page. */
function loadMesh(name: string) {
  let g = meshes.get(name);
  if (!g) {
    g = loadManifest().then(async (m) => {
      const entry = m.meshes[name], res = await fetch(`${BASE}${entry.file}?v=${m.version}`);
      if (!res.ok || !res.body) throw new Error(`${entry.file}: ${res.status}`);
      return unpack(new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()), entry);
    });
    meshes.set(name, g);
  }
  return g;
}

export interface Part { head: BufferGeometry; body: BufferGeometry; neck: V3 }
/** A person in one pose: the head and that body. */
export async function loadPart(id: string, pose: Pose): Promise<Part> {
  const who = (await loadManifest()).people[id], held = who?.poses[pose];
  if (!held) throw new Error(`${id} has no ${pose} body`);
  const [h, b] = await Promise.all([loadMesh(who.head), loadMesh(held.body)]);
  return { head: h, body: b, neck: held.neck };
}
