import { BufferAttribute, BufferGeometry, Color, CylinderGeometry, SphereGeometry } from "three";
import { turner, type Art, type Kind, type Part, type Tone, type V3 } from "./set";

/* Turns the parts of set.ts into meshes: every part of one kind goes into one geometry, coloured per corner,
   so a room of a few hundred pieces is a handful of draw calls. Boxes get their edges eased, because nothing
   in a real room has a razor edge. */

/* How far an edge is rounded, in metres: about what a carpenter's plane or a press leaves, a little more, so that it shows at the size the room is seen.
   A part is never rounded by more than 0.45 of its thinnest half, so a sheet of paper keeps a flat end. A part's own `ease` was written
   for the old, finer figures and is scaled up with them. */
const EASE: Record<Kind, number> = { paint: 0.012, wood: 0.02, cloth: 0.024, steel: 0.012, floor: 0, glass: 0.004 }, OWN = 2.2;
/** From this radius on an edge is rounded in two steps (roundedBox); under it, one flat strip is all that could be seen. */
const ROLL = 0.006;
/** How many metres one repeat of a kind's surface covers, along the grain and across it. */
const TILE: Record<Kind, [number, number]> = { paint: [2.3, 2.3], wood: [1.3, 0.32], cloth: [0.07, 0.07], steel: [0.3, 0.3], floor: [1.2, 1.2], glass: [1.3, 0.32] };

export interface Built { id: string; kind: Kind; cast: boolean; geometry: BufferGeometry; spans: { to: number; color: Tone }[]; shade?: Float32Array }
interface Heap { at: number[]; normal: number[]; uv: number[]; index: number[]; spans: Built["spans"] }
type Solid = { at: V3[]; normal: V3[]; index: number[] };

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

/** A box with its edges rounded in two steps, for an edge wide enough to be seen: the faces drawn in, a row of corners halfway round each edge,
    and normals that turn with the roll, so a highlight runs along it. `face` is the face whose sheet each corner is laid by: the corners halfway
    round are there once for each face they join, so the pattern runs round the edge and is not smeared across it. 72 corners, 92 triangles. */
function roundedBox(h: V3, r: number) {
  const at: V3[] = [], normal: V3[] = [], face: number[] = [], index: number[] = [];
  const signs = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x, y, z])));
  const bit = (s: number[]) => (s[0] > 0 ? 4 : 0) + (s[1] > 0 ? 2 : 0) + (s[2] > 0 ? 1 : 0);
  const F = (a: number, s: number[]) => a * 8 + bit(s), M = (a: number, j: number, s: number[]) => 24 + (a * 2 + j) * 8 + bit(s);
  for (let a = 0; a < 3; a++) for (const s of signs) {
    at[F(a, s)] = [0, 1, 2].map((k) => s[k] * (k === a ? h[k] : h[k] - r)) as unknown as V3;
    normal[F(a, s)] = [0, 1, 2].map((k) => (k === a ? s[k] : 0)) as unknown as V3;
    face[F(a, s)] = a;
    for (let j = 0; j < 2; j++) {
      const b = (a + 1 + j) % 3, d = [0, 1, 2].map((k) => (k === a || k === b ? s[k] * Math.SQRT1_2 : 0));
      at[M(a, j, s)] = [0, 1, 2].map((k) => s[k] * (h[k] - r) + r * d[k]) as unknown as V3;
      normal[M(a, j, s)] = d as unknown as V3;
      face[M(a, j, s)] = a;
    }
  }
  const tri = (i: number, j: number, k: number) => {
    const [p, q, t] = [at[i], at[j], at[k]];
    const n = [(q[1] - p[1]) * (t[2] - p[2]) - (q[2] - p[2]) * (t[1] - p[1]), (q[2] - p[2]) * (t[0] - p[0]) - (q[0] - p[0]) * (t[2] - p[2]), (q[0] - p[0]) * (t[1] - p[1]) - (q[1] - p[1]) * (t[0] - p[0])];
    if (n[0] * (p[0] + q[0] + t[0]) + n[1] * (p[1] + q[1] + t[1]) + n[2] * (p[2] + q[2] + t[2]) >= 0) index.push(i, j, k); else index.push(i, k, j);
  };
  const flip = (s: number[], k: number) => s.map((v, i) => (i === k ? -v : v));
  for (let a = 0; a < 3; a++) {
    for (const side of [-1, 1]) {
      const s = [1, 1, 1];
      s[a] = side;
      const b = (a + 1) % 3, c = (a + 2) % 3, [s1, s2, s3] = [flip(s, b), flip(flip(s, b), c), flip(s, c)];
      tri(F(a, s), F(a, s1), F(a, s2));
      tri(F(a, s), F(a, s2), F(a, s3));
    }
    for (const s of signs) {
      tri(F(a, s), M(a, 0, s), M(a, 1, s));
      // the half of each edge's roll that belongs to this face
      for (let j = 0; j < 2; j++) {
        const c = 3 - a - ((a + 1 + j) % 3);
        if (s[c] < 0) continue;
        const t = flip(s, c);
        tri(F(a, s), M(a, j, s), M(a, j, t));
        tri(F(a, s), M(a, j, t), F(a, t));
      }
    }
  }
  for (const s of signs) tri(M(0, 0, s), M(1, 0, s), M(2, 0, s));
  return { at, normal, index, face };
}

/** A flat box with its corners rounded as well (a table top, a laptop): one outline, drawn as a side, a roll of `r` at the top and the bottom, and two faces. */
function slab(h: V3, corner: number, r: number): Solid {
  const at: V3[] = [], normal: V3[] = [], index: number[] = [], N = 6, out: [number, number, number, number][] = [];
  for (const [sx, sz, from] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= N; i++) {
    const t = ((from + i / N) * Math.PI) / 2;
    out.push([sx * (h[0] - corner), sz * (h[2] - corner), Math.cos(t), Math.sin(t)]);
  }
  const n = out.length;
  // rings from the middle of the underside, round the edge, to the middle of the top: [height, how far in, the normal's share outwards, its share up]
  const rings = [[-h[1], r, 0, -1], ...(r ? [[-h[1] + r * 0.3, r * 0.3, 0.7, -0.7]] : []), [-h[1] + r, 0, 1, 0], [h[1] - r, 0, 1, 0], ...(r ? [[h[1] - r * 0.3, r * 0.3, 0.7, 0.7]] : []), [h[1], r, 0, 1]];
  for (const [y, inset, side, up] of rings) for (const [cx, cz, c, s] of out) { at.push([cx + c * (corner - inset), y, cz + s * (corner - inset)]); normal.push([c * side, up, s * side]); }
  for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + ((i + 1) % n); index.push(a, a + n, b, b, a + n, b + n); }
  for (const [ring, y, up] of [[0, -h[1], -1], [rings.length - 1, h[1], 1]]) {
    const mid = at.length;
    at.push([0, y, 0]);
    normal.push([0, up, 0]);
    for (let i = 0; i < n; i++) { const a = ring * n + i, b = ring * n + ((i + 1) % n); if (up > 0) index.push(mid, b, a); else index.push(mid, a, b); }
  }
  return { at, normal, index };
}

/** A big plain box of the shell as a net of small squares, so that the shading of corners has somewhere to be written.
    Its underside and its back are left out: no camera of ours gets round there. */
function nettedBox(h: V3, cell = 0.34): Solid {
  const at: V3[] = [], normal: V3[] = [], index: number[] = [];
  for (let a = 0; a < 3; a++) for (const side of [-1, 1]) {
    if (side < 0 && a > 0) continue;
    const b = (a + 1) % 3, c = (a + 2) % 3, nb = Math.max(1, Math.ceil((2 * h[b]) / cell)), nc = Math.max(1, Math.ceil((2 * h[c]) / cell)), base = at.length;
    for (let j = 0; j <= nc; j++) for (let i = 0; i <= nb; i++) {
      const p = [0, 0, 0], n = [0, 0, 0];
      p[a] = side * h[a]; p[b] = h[b] * ((2 * i) / nb - 1); p[c] = h[c] * ((2 * j) / nc - 1);
      n[a] = side;
      at.push([p[0], p[1], p[2]]);
      normal.push([n[0], n[1], n[2]]);
    }
    for (let j = 0; j < nc; j++) for (let i = 0; i < nb; i++) {
      const k = base + j * (nb + 1) + i, quad = side > 0 ? [k, k + 1, k + nb + 2, k, k + nb + 2, k + nb + 1] : [k, k + nb + 2, k + 1, k, k + nb + 1, k + nb + 2];
      index.push(...quad);
    }
  }
  return { at, normal, index };
}

const ROUND = new Map<string, BufferGeometry>();
/** A tube or a dome one unit across and one high, standing on y = -0.5. A wide one has more sides, or it shows them. */
function round(shape: "tube" | "dome", taper: number, wide: boolean) {
  const key = shape + taper + wide;
  let g = ROUND.get(key);
  if (!g) ROUND.set(key, (g = shape === "tube" ? new CylinderGeometry(0.5 * Math.min(1, taper), 0.5 * Math.min(1, 1 / taper), 1, wide ? 56 : 18) : new SphereGeometry(0.5, 16, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 2, 1).translate(0, -0.5, 0)));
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
    const g = round(p.shape, p.taper ?? 1, Math.max(size[0], size[2]) > 0.6), at = g.attributes.position, normal = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < at.count; i++) {
      // a squashed tube: its normals lean the other way
      const n: V3 = [normal.getX(i) / size[0], normal.getY(i) / size[1], normal.getZ(i) / size[2]], l = Math.hypot(...n);
      // on a round top that is not steel the sheet is laid flat, as on a table; round a side it is wrapped
      const flat = kind !== "steel" && Math.abs(normal.getY(i)) > 0.9;
      put([at.getX(i) * size[0], at.getY(i) * size[1], at.getZ(i) * size[2]], [n[0] / l, n[1] / l, n[2] / l], flat ? (at.getX(i) * size[0]) / tu + off : uv.getX(i) + off, flat ? (at.getZ(i) * size[2]) / tv : kind === "steel" ? uv.getY(i) : (uv.getY(i) * size[1]) / tv);
    }
    for (let i = 0; i < (g.index?.count ?? 0); i++) heap.index.push(base + (g.index?.getX(i) ?? 0));
  } else {
    const h: V3 = [size[0] / 2, size[1] / 2, size[2] / 2], r = p.whole ? Math.min(p.ease ?? 0, ...h) : Math.min(p.ease === undefined ? EASE[kind] : p.ease * OWN, 0.45 * Math.min(...h));
    const long = h[0] >= h[1] && h[0] >= h[2] ? 0 : h[2] >= h[1] ? 2 : 1; // the grain runs the long way
    const { at, normal, index, face }: Solid & { face?: number[] } = p.corner ? slab(h, p.corner, r) : p.cast === false && r === 0 && Math.max(...size) > 0.7 ? nettedBox(h) : r >= ROLL ? roundedBox(h, r) : easedBox(h, r);
    at.forEach((v, i) => {
      const a = face ? face[i] : p.corner ? (Math.abs(normal[i][1]) > 0.6 ? 1 : Math.abs(normal[i][0]) > 0.7 ? 0 : 2) : normal[i][0] ? 0 : normal[i][1] ? 1 : 2, [b, c] = a === long ? [(a + 1) % 3, (a + 2) % 3] : [long, 3 - a - long];
      // the floor and the paint are laid by where they are in the room, so the pattern runs on from one box to the next
      if (kind === "floor") put(v, normal[i], a === 1 ? (v[0] + mid[0]) / tu : (v[0] + v[2] + mid[0] + mid[2]) / tu, a === 1 ? (v[2] + mid[2]) / tv : v[1] / tv);
      else if (kind === "paint" && !p.turn) put(v, normal[i], (v[a === 0 ? 2 : 0] + mid[a === 0 ? 2 : 0]) / tu, (v[a === 1 ? 2 : 1] + mid[a === 1 ? 2 : 1]) / tv);
      else put(v, normal[i], v[b] / tu + off, v[c] / tv + off * 7);
    });
    for (const i of index) heap.index.push(base + i);
  }
  heap.spans.push({ to: heap.at.length / 3, color: p.color });
}

/* Shading of corners, worked out once: the room never changes. What is solid is marked in a coarse grid, and each corner of each part
   looks out along seven ways, a little way, to see how much of the room it is open to. A few milliseconds, no rays, no extra pass. */
const CELL = 0.08, REACH = [0.13, 0.27, 0.46], WEIGH = [1, 0.7, 0.42];
const LOOKS: V3[] = [[0, 0, 1], ...[0, 1, 2, 3, 4, 5].map((k): V3 => [Math.sin(1.05) * Math.cos(k * 1.047 + 0.4), Math.sin(1.05) * Math.sin(k * 1.047 + 0.4), Math.cos(1.05)])];
function openness(parts: Part[]) {
  const boxes = parts.map((p) => {
    const mid = [(p.min[0] + p.max[0]) / 2, (p.min[1] + p.max[1]) / 2, (p.min[2] + p.max[2]) / 2], spin = turner(p.turn ?? [0, 0, 0]);
    const all = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => spin([(x * (p.max[0] - p.min[0])) / 2, (y * (p.max[1] - p.min[1])) / 2, (z * (p.max[2] - p.min[2])) / 2]))));
    return [0, 1, 2].map((k) => [mid[k] + Math.min(...all.map((v) => v[k])), mid[k] + Math.max(...all.map((v) => v[k]))]);
  });
  const lo = [0, 1, 2].map((k) => Math.min(...boxes.map((b) => b[k][0])) - CELL), n = [0, 1, 2].map((k) => Math.ceil((Math.max(...boxes.map((b) => b[k][1])) - lo[k]) / CELL) + 2);
  const solid = new Uint8Array(n[0] * n[1] * n[2]);
  for (const b of boxes) {
    // a cell is solid if its middle is inside a part
    const [x0, y0, z0] = [0, 1, 2].map((k) => Math.ceil((b[k][0] - lo[k]) / CELL - 0.5)), [x1, y1, z1] = [0, 1, 2].map((k) => Math.floor((b[k][1] - lo[k]) / CELL - 0.5));
    for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) solid.fill(1, (z * n[1] + y) * n[0] + x0, (z * n[1] + y) * n[0] + x1 + 1);
  }
  const hit = (x: number, y: number, z: number) => {
    const [i, j, k] = [Math.floor((x - lo[0]) / CELL), Math.floor((y - lo[1]) / CELL), Math.floor((z - lo[2]) / CELL)];
    return i >= 0 && j >= 0 && k >= 0 && i < n[0] && j < n[1] && k < n[2] && solid[(k * n[1] + j) * n[0] + i] === 1;
  };
  return (x: number, y: number, z: number, nx: number, ny: number, nz: number) => {
    // two ways across the face, to turn the seven looks towards where it faces
    const s = Math.abs(ny) < 0.9 ? [0, 1, 0] : [1, 0, 0], t = [s[1] * nz - s[2] * ny, s[2] * nx - s[0] * nz, s[0] * ny - s[1] * nx], tl = Math.hypot(t[0], t[1], t[2]) || 1;
    const u = [t[0] / tl, t[1] / tl, t[2] / tl], w = [ny * u[2] - nz * u[1], nz * u[0] - nx * u[2], nx * u[1] - ny * u[0]];
    let shut = 0, of = 0;
    for (const [a, b, c] of LOOKS) {
      const d = [u[0] * a + w[0] * b + nx * c, u[1] * a + w[1] * b + ny * c, u[2] * a + w[2] * b + nz * c];
      const near = REACH.findIndex((r) => hit(x + d[0] * r, y + d[1] * r, z + d[2] * r));
      shut += c * (near < 0 ? 0 : WEIGH[near]);
      of += c;
    }
    return 1 - 0.62 * (shut / of);
  };
}

/** One geometry for each kind of surface, and for what casts a shadow and what does not. Colours come later, from tint().
    With `shaded`, each corner also learns how open it is to the room, and tint() darkens it by that. */
export function build(parts: Part[], shaded = false): Built[] {
  const heaps = new Map<string, Heap>();
  for (const p of parts) {
    if (p.bare) continue;
    const id = (p.kind ?? "paint") + (p.cast === false ? "-shell" : "");
    let heap = heaps.get(id);
    if (!heap) heaps.set(id, (heap = { at: [], normal: [], uv: [], index: [], spans: [] }));
    add(heap, p);
  }
  const built = [...heaps].map(([id, heap]): Built => {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(heap.at), 3));
    geometry.setAttribute("normal", new BufferAttribute(new Float32Array(heap.normal), 3));
    geometry.setAttribute("uv", new BufferAttribute(new Float32Array(heap.uv), 2));
    geometry.setAttribute("color", new BufferAttribute(new Float32Array(heap.at.length), 3));
    geometry.setIndex(heap.at.length / 3 > 65535 ? new BufferAttribute(new Uint32Array(heap.index), 1) : new BufferAttribute(new Uint16Array(heap.index), 1));
    geometry.computeBoundingSphere();
    return { id, kind: id.split("-")[0] as Kind, cast: !id.endsWith("-shell"), geometry, spans: heap.spans };
  });
  if (shaded) shadeCorners(built, parts);
  return built;
}

/** Works out how open each corner of what was built is to the room. Its own step, so that a slow phone can take a breath between building and shading. */
export function shadeCorners(built: Built[], parts: Part[]) {
  const open = openness(parts);
  for (const b of built) {
    const at = b.geometry.attributes.position, n = b.geometry.attributes.normal;
    b.shade = Float32Array.from({ length: at.count }, (_, i) => open(at.getX(i), at.getY(i), at.getZ(i), n.getX(i), n.getY(i), n.getZ(i)));
  }
}

/** Paints the parts in the colours of the time of day and the colour option on screen. */
export function tint(built: Built[], paint: Record<Tone, string>) {
  const c = new Color();
  for (const { geometry, spans, shade } of built) {
    const color = geometry.attributes.color as BufferAttribute;
    let i = 0;
    for (const span of spans) {
      c.set(paint[span.color]);
      for (; i < span.to; i++) { const k = shade ? shade[i] : 1; color.setXYZ(i, c.r * k, c.g * k, c.b * k); }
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
