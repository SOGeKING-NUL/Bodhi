import { BufferAttribute, BufferGeometry, Color, CylinderGeometry, SphereGeometry } from "three";
import { turner, type Art, type Kind, type Part, type Tone, type V3 } from "./set";

/* Turns the parts of set.ts into meshes: every part of one kind goes into one geometry, coloured per corner,
   so a room of a few hundred pieces is a handful of draw calls. Boxes get their edges eased, because nothing
   in a real room has a razor edge. */

const EASE: Record<Kind, number> = { paint: 0.004, wood: 0.007, cloth: 0.02, steel: 0.004, floor: 0 };
/** How many metres one repeat of a kind's surface covers, along the grain and across it. */
const TILE: Record<Kind, [number, number]> = { paint: [1, 1], wood: [1.3, 0.32], cloth: [0.07, 0.07], steel: [1, 1], floor: [1.2, 1.2] };

export interface Built { id: string; kind: Kind; cast: boolean; geometry: BufferGeometry; spans: { to: number; color: Tone }[] }
interface Heap { at: number[]; normal: number[]; uv: number[]; index: number[]; spans: Built["spans"] }

/** A box as 24 corners: six faces drawn in a little, a strip along each edge, a triangle at each corner.
    The strips run from one face's normal to the next one's, so light rolls round the edge. */
function easedBox(h: V3, r: number) {
  const at: V3[] = [], normal: V3[] = [], index: number[] = [];
  const id = (a: number, s: number[]) => a * 8 + (s[a] > 0 ? 4 : 0) + (s[(a + 1) % 3] > 0 ? 2 : 0) + (s[(a + 2) % 3] > 0 ? 1 : 0);
  const signs = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x, y, z])));
  for (let a = 0; a < 3; a++) for (const s of signs) {
    const p = [0, 0, 0], n = [0, 0, 0];
    for (let k = 0; k < 3; k++) p[k] = s[k] * (k === a ? h[k] : h[k] - r);
    n[a] = s[a];
    at[id(a, s)] = [p[0], p[1], p[2]];
    normal[id(a, s)] = [n[0], n[1], n[2]];
  }
  // wound so that every triangle faces away from the middle
  const tri = (i: number, j: number, k: number) => {
    const [p, q, t] = [at[i], at[j], at[k]];
    const n = [(q[1] - p[1]) * (t[2] - p[2]) - (q[2] - p[2]) * (t[1] - p[1]), (q[2] - p[2]) * (t[0] - p[0]) - (q[0] - p[0]) * (t[2] - p[2]), (q[0] - p[0]) * (t[1] - p[1]) - (q[1] - p[1]) * (t[0] - p[0])];
    if (n[0] * (p[0] + q[0] + t[0]) + n[1] * (p[1] + q[1] + t[1]) + n[2] * (p[2] + q[2] + t[2]) >= 0) index.push(i, j, k); else index.push(i, k, j);
  };
  const flip = (s: number[], k: number) => s.map((v, i) => (i === k ? -v : v));
  for (let a = 0; a < 3; a++) for (const side of [-1, 1]) {
    const s = [1, 1, 1];
    s[a] = side;
    const b = (a + 1) % 3, c = (a + 2) % 3, [s1, s2, s3] = [flip(s, b), flip(flip(s, b), c), flip(s, c)];
    tri(id(a, s), id(a, s1), id(a, s2));
    tri(id(a, s), id(a, s2), id(a, s3));
  }
  if (r > 0) {
    for (const s of signs) tri(id(0, s), id(1, s), id(2, s));
    for (let a = 0; a < 3; a++) for (const s of signs) {
      const b = (a + 1) % 3, c = (a + 2) % 3;
      if (s[c] < 0) continue;
      const t = flip(s, c);
      tri(id(a, s), id(b, s), id(b, t));
      tri(id(a, s), id(b, t), id(a, t));
    }
  }
  return { at, normal, index };
}

const ROUND = new Map<string, BufferGeometry>();
/** A tube or a dome one unit across and one high, standing on y = -0.5. */
function round(shape: "tube" | "dome", taper: number) {
  const key = shape + taper;
  let g = ROUND.get(key);
  if (!g) ROUND.set(key, (g = shape === "tube" ? new CylinderGeometry(0.5 * Math.min(1, taper), 0.5 * Math.min(1, 1 / taper), 1, 18) : new SphereGeometry(0.5, 16, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 2, 1).translate(0, -0.5, 0)));
  return g;
}

/** A number from 0 to 1 that is always the same for the same part, so no two planks share their grain. */
const shift = (p: Part) => { const x = Math.sin(p.min[0] * 12.9898 + p.min[1] * 78.233 + p.min[2] * 37.719) * 43758.5453; return x - Math.floor(x); };

function add(heap: Heap, p: Part) {
  const kind = p.kind ?? "paint", [tu, tv] = TILE[kind], off = shift(p);
  const size: V3 = [p.max[0] - p.min[0], p.max[1] - p.min[1], p.max[2] - p.min[2]], mid: V3 = [(p.min[0] + p.max[0]) / 2, (p.min[1] + p.max[1]) / 2, (p.min[2] + p.max[2]) / 2];
  const spin = p.turn ? turner(p.turn) : (v: V3) => v, base = heap.at.length / 3;
  const put = (v: V3, n: V3, u: number, w: number) => {
    const [a, b] = [spin(v), spin(n)];
    heap.at.push(a[0] + mid[0], a[1] + mid[1], a[2] + mid[2]);
    heap.normal.push(b[0], b[1], b[2]);
    heap.uv.push(u, w);
  };
  if (p.shape) {
    const g = round(p.shape, p.taper ?? 1), at = g.attributes.position, normal = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < at.count; i++) {
      // a squashed tube: its normals lean the other way
      const n: V3 = [normal.getX(i) / size[0], normal.getY(i) / size[1], normal.getZ(i) / size[2]], l = Math.hypot(...n);
      put([at.getX(i) * size[0], at.getY(i) * size[1], at.getZ(i) * size[2]], [n[0] / l, n[1] / l, n[2] / l], uv.getX(i) + off, kind === "steel" ? uv.getY(i) : (uv.getY(i) * size[1]) / tv);
    }
    for (let i = 0; i < (g.index?.count ?? 0); i++) heap.index.push(base + (g.index?.getX(i) ?? 0));
  } else {
    const h: V3 = [size[0] / 2, size[1] / 2, size[2] / 2], r = Math.min(p.ease ?? EASE[kind], 0.45 * Math.min(...h));
    const long = h[0] >= h[1] && h[0] >= h[2] ? 0 : h[2] >= h[1] ? 2 : 1; // the grain runs the long way
    const { at, normal, index } = easedBox(h, r);
    at.forEach((v, i) => {
      const a = Math.floor(i / 8), [b, c] = a === long ? [(a + 1) % 3, (a + 2) % 3] : [long, 3 - a - long];
      if (kind === "floor") put(v, normal[i], a === 1 ? (v[0] + mid[0]) / tu : (v[0] + v[2] + mid[0] + mid[2]) / tu, a === 1 ? (v[2] + mid[2]) / tv : v[1] / tv);
      // steel: one sweep of light across each face, whatever its size
      else if (kind === "steel") put(v, normal[i], v[a === 0 ? 2 : 0] / (2 * h[a === 0 ? 2 : 0]) + 0.5 + off * 0.3, v[a === 1 ? 2 : 1] / tv);
      else put(v, normal[i], v[b] / tu + off, v[c] / tv + off * 7);
    });
    for (const i of index) heap.index.push(base + i);
  }
  heap.spans.push({ to: heap.at.length / 3, color: p.color });
}

/** One geometry for each kind of surface, and for what casts a shadow and what does not. Colours come later, from tint(). */
export function build(parts: Part[]): Built[] {
  const heaps = new Map<string, Heap>();
  for (const p of parts) {
    const id = (p.kind ?? "paint") + (p.cast === false ? "-shell" : "");
    let heap = heaps.get(id);
    if (!heap) heaps.set(id, (heap = { at: [], normal: [], uv: [], index: [], spans: [] }));
    add(heap, p);
  }
  return [...heaps].map(([id, heap]) => {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(heap.at), 3));
    geometry.setAttribute("normal", new BufferAttribute(new Float32Array(heap.normal), 3));
    geometry.setAttribute("uv", new BufferAttribute(new Float32Array(heap.uv), 2));
    geometry.setAttribute("color", new BufferAttribute(new Float32Array(heap.at.length), 3));
    geometry.setIndex(heap.at.length / 3 > 65535 ? new BufferAttribute(new Uint32Array(heap.index), 1) : new BufferAttribute(new Uint16Array(heap.index), 1));
    geometry.computeBoundingSphere();
    return { id, kind: id.split("-")[0] as Kind, cast: !id.endsWith("-shell"), geometry, spans: heap.spans };
  });
}

/** Paints the parts in the colours of the time of day and the colour option on screen. */
export function tint(built: Built[], paint: Record<Tone, string>) {
  const c = new Color();
  for (const { geometry, spans } of built) {
    const color = geometry.attributes.color as BufferAttribute;
    let i = 0;
    for (const span of spans) {
      c.set(paint[span.color]);
      for (; i < span.to; i++) color.setXYZ(i, c.r, c.g, c.b);
    }
    color.needsUpdate = true;
  }
}

/** The sheet that textures.ts draws the pictures on: its size, and where each one is on it, [x, y, w, h], in pixels from the top left. */
export interface Sheet { size: readonly [number, number]; where: Record<Art, readonly [number, number, number, number]> }
/** The pictures as one mesh: a rectangle a hair off the broad face of every part that carries one. */
export function pictures(parts: Part[], sheet: Sheet) {
  const at: number[] = [], normal: number[] = [], uv: number[] = [], index: number[] = [];
  for (const p of parts) {
    if (!p.art) continue;
    const h = [(p.max[0] - p.min[0]) / 2, (p.max[1] - p.min[1]) / 2, (p.max[2] - p.min[2]) / 2], mid = [(p.min[0] + p.max[0]) / 2, (p.min[1] + p.max[1]) / 2, (p.min[2] + p.max[2]) / 2];
    const thin = h[0] <= h[1] && h[0] <= h[2] ? 0 : h[1] <= h[2] ? 1 : 2;
    // the picture's right and its top, seen from the + side of the thin axis
    const [right, up]: V3[] = thin === 0 ? [[0, 0, -1], [0, 1, 0]] : thin === 1 ? [[1, 0, 0], [0, 0, -1]] : [[1, 0, 0], [0, 1, 0]];
    const out: V3 = [thin === 0 ? 1 : 0, thin === 1 ? 1 : 0, thin === 2 ? 1 : 0], spin = turner(p.turn ?? [0, 0, 0]);
    const half = (axis: V3) => Math.abs(axis[0]) * h[0] + Math.abs(axis[1]) * h[1] + Math.abs(axis[2]) * h[2];
    const [W, H] = sheet.size, [x, y, w, d] = sheet.where[p.art].map((v, k) => v / (k % 2 ? H : W)), base = at.length / 3, n = spin(out);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j]) => {
      const corner = (k: number) => right[k] * i * half(right) + up[k] * j * half(up) + out[k] * (h[thin] + 0.0012);
      const v = spin([corner(0), corner(1), corner(2)]);
      at.push(v[0] + mid[0], v[1] + mid[1], v[2] + mid[2]);
      normal.push(n[0], n[1], n[2]);
      uv.push(x + (w * (i + 1)) / 2, 1 - y - (d * (1 - j)) / 2);
    });
    index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  geometry.setIndex(index);
  return geometry;
}

/** Soft shadows on the floor under things that stand on it: each footprint as nine patches, so the soft edge is as wide for a pot as for a desk. */
export function footprints(prints: readonly (readonly [number, number, number, number])[], y: number, edge = 0.17) {
  const at: number[] = [], uv: number[] = [], index: number[] = [];
  for (const [x0, z0, x1, z1] of prints) {
    const xs = [x0 - edge, x0 + edge * 0.4, x1 - edge * 0.4, x1 + edge], zs = [z0 - edge, z0 + edge * 0.4, z1 - edge * 0.4, z1 + edge], t = [0, 0.3, 0.7, 1], base = at.length / 3;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { at.push(xs[i], y, zs[j]); uv.push(t[i], t[j]); }
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const a = base + j * 4 + i; index.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  geometry.setIndex(index);
  return geometry;
}
