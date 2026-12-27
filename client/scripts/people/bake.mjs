// Bakes the people: node scripts/people/bake.mjs [name ...] [--draft]
//   name     only meshes whose name contains it (priya, head, standing, seated ...), or any of several
//   --draft  coarser cells, to look at a sculpt quickly
// Writes one .bin per mesh and manifest.json into public/people/.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PEOPLE } from "./cast.mjs";
import { bake } from "./mesh.mjs";

const OUT = fileURLToPath(new URL("../../public/people/", import.meta.url));
const args = process.argv.slice(2), draft = args.includes("--draft"), only = args.filter((a) => !a.startsWith("--"));
const wanted = (r) => !only.length || only.some((a) => r.name.includes(a));
const fieldOf = (r) => { const o = new Float64Array(4); return (x, y, z) => r.join(r.parts(x, y, z, o)); };
const coarse = (r) => ({ ...r, cell: r.cell * 1.6, fine: r.fine?.map((f) => ({ ...f, cell: f.cell * 1.6 })) });

mkdirSync(OUT, { recursive: true });
const file = OUT + "manifest.json";
/** Changes the manifest on disk in one go: two bakes may be running, and neither may write over what the other has just added.
    For the same reason a bake of a part writes only the people it baked, and only a bake of everyone clears out what no longer exists. */
const note = (change) => {
  const manifest = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { meshes: {}, people: {} };
  change(manifest);
  writeFileSync(file, JSON.stringify(manifest));
};
const people = {};
let total = 0;

for (const [id, { head, standing, seated }] of Object.entries(PEOPLE)) {
  // each part is shaded by the other: the head darkens the shoulders, the body the underside of the chin
  const headF = fieldOf(head), bodies = [standing, seated].filter(Boolean), under = bodies[0], bodyF = fieldOf(under);
  // (occlusion looks 11 cm round a point, so where the other part is farther off than that it is not asked)
  for (const body of bodies) body.shade = (x, y, z) => (y - body.neck[1] < -0.45 ? 1 : headF(x - body.neck[0], y - body.neck[1], z - body.neck[2]));
  head.shade = (x, y, z) => (y > 0.24 ? 1 : bodyF(x + under.neck[0], y + under.neck[1], z + under.neck[2]));
  if (![head, ...bodies].some(wanted)) continue;

  for (const recipe of [head, ...bodies]) {
    if (!wanted(recipe)) continue;
    const { bytes, entry, ms } = bake(draft ? coarse(recipe) : recipe);
    writeFileSync(OUT + entry.file, bytes);
    note((m) => { m.meshes[recipe.name] = entry; });
    total += bytes.length;
    console.log(`${recipe.name}: ${entry.verts} vertices, ${(bytes.length / 1024).toFixed(0)} KB, ${(ms / 1000).toFixed(1)} s`);
  }
  const r4 = (v) => v.map((n) => +n.toFixed(4));
  people[id] = {
    head: head.name,
    poses: Object.fromEntries([["standing", standing], ["seated", seated]].filter(([, b]) => b).map(([pose, b]) => [pose, { body: b.name, neck: r4(b.neck) }])),
  };
}
note((m) => {
  m.people = only.length ? { ...m.people, ...people } : people;
  if (!only.length) for (const name of Object.keys(m.meshes)) if (!Object.values(PEOPLE).some((p) => [p.head, p.standing, p.seated].some((r) => r?.name === name))) delete m.meshes[name];
  m.version = Date.now();
});
console.log(`${(total / 1024).toFixed(0)} KB written`);
