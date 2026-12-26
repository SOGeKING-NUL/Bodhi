import { BufferAttribute, BufferGeometry, InterleavedBuffer, InterleavedBufferAttribute, Sphere, Vector3 } from "three";

/* Reads the meshes that scripts/people/bake.mjs writes into public/people/.
   One gzipped file per mesh, opened here rather than by the server (servers do not compress a .bin). Inside, every
   number is the change from the one before it, in planes: x, y and z (16 bits, low bytes then high), eight bytes of
   paint per vertex (four material distances, then occlusion and three pattern weights), then the quads. */

export type Pose = "standing" | "seated";
type V3 = [number, number, number];
export interface Entry { file: string; bytes: number; verts: number; quads: number; min: V3; max: V3; step: number }
export interface Baked { head: string; alt?: Record<string, string>; poses: Partial<Record<Pose, { body: string; neck: V3 }>> }
export interface Manifest { version: number; meshes: Record<string, Entry>; people: Record<string, Baked> }

const BASE = "/people/";
let manifest: Promise<Manifest> | undefined;
const meshes = new Map<string, Promise<BufferGeometry>>();

/** What three's computeVertexNormals gives, to the last bit, in plain arithmetic: on fifteen thousand corners its vectors take several times as long. */
function normals(at: Float32Array, index: Uint16Array) {
  const n = new Float32Array(at.length);
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3;
    const ux = at[c] - at[b], uy = at[c + 1] - at[b + 1], uz = at[c + 2] - at[b + 2], vx = at[a] - at[b], vy = at[a + 1] - at[b + 1], vz = at[a + 2] - at[b + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    n[a] += x; n[a + 1] += y; n[a + 2] += z; n[b] += x; n[b + 1] += y; n[b + 2] += z; n[c] += x; n[c + 1] += y; n[c + 2] += z;
  }
  for (let i = 0; i < n.length; i += 3) { const x = n[i], y = n[i + 1], z = n[i + 2], k = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); n[i] = x * k; n[i + 1] = y * k; n[i + 2] = z * k; }
  return n;
}

const breath = () => new Promise<void>((next) => setTimeout(next));
/** In three short tasks, so that a scroll which is going on meanwhile keeps its frames. */
async function unpack(raw: Uint8Array, { verts, quads, min, max, step }: Entry) {
  const at = new Float32Array(verts * 3), paint = new Uint8Array(verts * 8), index = new Uint16Array(quads * 6);
  let o = 0;
  for (let k = 0; k < 3; k++, o += verts * 2) for (let i = 0, v = 0; i < verts; i++) { v = (v + raw[o + i] + (raw[o + verts + i] << 8)) & 65535; at[i * 3 + k] = min[k] + v * step; }
  for (let k = 0; k < 8; k++, o += verts) for (let i = 0, v = 0; i < verts; i++) { v = (v + raw[o + i]) & 255; paint[i * 8 + k] = v; }
  await breath();
  // a quad a b c d is the triangles a b c and a c d; the first corner is a running total, the others are measured from it
  for (let i = 0, a = 0; i < quads; i++) { a = (a + raw[o + i] + (raw[o + quads + i] << 8)) & 65535; index[i * 6] = index[i * 6 + 3] = a; }
  o += quads * 2;
  for (const slots of [[1], [2, 4], [5]]) {
    for (let i = 0; i < quads; i++) { const v = (index[i * 6] + raw[o + i] + (raw[o + quads + i] << 8)) & 65535; for (const s of slots) index[i * 6 + s] = v; }
    o += quads * 2;
  }
  const g = new BufferGeometry(), packed = new InterleavedBuffer(paint, 8);
  g.setAttribute("position", new BufferAttribute(at, 3));
  g.setAttribute("aMat", new InterleavedBufferAttribute(packed, 4, 0, true));
  g.setAttribute("aPat", new InterleavedBufferAttribute(packed, 4, 4, true));
  g.setIndex(new BufferAttribute(index, 1));
  await breath();
  g.setAttribute("normal", new BufferAttribute(normals(at, index), 3));
  const middle = new Vector3(...min).add(new Vector3(...max)).multiplyScalar(0.5);
  g.boundingSphere = new Sphere(middle, middle.distanceTo(new Vector3(...max)));
  return g;
}

/** What has been baked: every mesh and its size, and which meshes make up each person. */
export const loadManifest = () => (manifest ??= fetch(BASE + "manifest.json", { cache: "no-cache" }).then((r) => r.json() as Promise<Manifest>));

/** One mesh by name, fetched once and kept for the life of the page. */
export function loadMesh(name: string) {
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
/** A person in one pose: the head and that body. `alt` asks for another head baked for them, if there is one (the face treatments on the people page). */
export async function loadPart(id: string, pose: Pose, alt?: string): Promise<Part> {
  const who = (await loadManifest()).people[id], held = who?.poses[pose];
  if (!held) throw new Error(`${id} has no ${pose} body`);
  const [h, b] = await Promise.all([loadMesh((alt && who.alt?.[alt]) || who.head), loadMesh(held.body)]);
  return { head: h, body: b, neck: held.neck };
}
