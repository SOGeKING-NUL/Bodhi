// Bakes the people: node scripts/people/bake.mjs [name] [--draft]
//   name     only meshes whose name contains it (priya, head, standing, seated ...)
//   --draft  coarser cells, to look at a sculpt quickly
// Writes one .bin per mesh and manifest.json into public/people/.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PEOPLE } from "./cast.mjs";
import { bake } from "./mesh.mjs";

const OUT = fileURLToPath(new URL("../../public/people/", import.meta.url));
const args = process.argv.slice(2), draft = args.includes("--draft"), only = args.find((a) => !a.startsWith("--"));
const fieldOf = (r) => { const o = new Float64Array(4); return (x, y, z) => r.join(r.parts(x, y, z, o)); };
const coarse = (r) => ({ ...r, cell: r.cell * 1.6, fine: r.fine?.map((f) => ({ ...f, cell: f.cell * 1.6 })) });

mkdirSync(OUT, { recursive: true });
const file = OUT + "manifest.json";
const manifest = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { meshes: {}, people: {} };
let total = 0, live = false;

for (const [id, { head, alt = {}, softer = {}, standing, seated }] of Object.entries(PEOPLE)) {
  // each part is shaded by the other: the head darkens the shoulders, the body the underside of the chin
  const headF = fieldOf(head), bodies = [standing, seated].filter(Boolean), under = bodies[0], bodyF = fieldOf(under);
  for (const body of bodies) body.shade = (x, y, z) => headF(x - body.neck[0], y - body.neck[1], z - body.neck[2]);
  for (const h of [head, ...Object.values(alt)]) h.shade = (x, y, z) => bodyF(x + under.neck[0], y + under.neck[1], z + under.neck[2]);
  // a softer head and the bodies made for it (`softer`) shade each other; like an alternate head, those bodies are new files under new names
  const softs = [softer.standing, softer.seated].filter(Boolean);
  if (softs.length) {
    const softF = fieldOf(alt.soft), own = softs[0], ownF = fieldOf(own);
    for (const body of softs) body.shade = (x, y, z) => softF(x - body.neck[0], y - body.neck[1], z - body.neck[2]);
    alt.soft.shade = (x, y, z) => ownF(x + own.neck[0], y + own.neck[1], z + own.neck[2]);
  }
  const extra = [...Object.values(alt), ...softs];

  for (const recipe of [head, ...bodies, ...extra]) {
    if (only && !recipe.name.includes(only)) continue;
    const { bytes, entry, ms } = bake(draft ? coarse(recipe) : recipe);
    writeFileSync(OUT + entry.file, bytes);
    manifest.meshes[recipe.name] = entry;
    if (!extra.includes(recipe)) live = true;
    total += bytes.length;
    console.log(`${recipe.name}: ${entry.verts} vertices, ${(bytes.length / 1024).toFixed(0)} KB, ${(ms / 1000).toFixed(1)} s`);
  }
  const r4 = (v) => v.map((n) => +n.toFixed(4));
  manifest.people[id] = {
    head: head.name,
    alt: Object.fromEntries(Object.entries(alt).map(([k, h]) => [k, h.name])),
    poses: Object.fromEntries([["standing", standing], ["seated", seated]].filter(([, b]) => b).map(([pose, b]) => [pose, { body: b.name, neck: r4(b.neck) }])),
    ...(softs.length ? { softer: Object.fromEntries(softs.map((b, i) => [i ? "seated" : "standing", { body: b.name, neck: r4(b.neck) }])) } : {}),
  };
}
for (const name of Object.keys(manifest.meshes)) if (!Object.values(PEOPLE).some((p) => [p.head, ...Object.values(p.alt ?? {}), ...Object.values(p.softer ?? {}), p.standing, p.seated].some((r) => r?.name === name))) delete manifest.meshes[name];
if (live) manifest.version = Date.now(); // an alternate head or body is a new file under a new name: it does not make browsers fetch everyone else again
writeFileSync(file, JSON.stringify(manifest));
console.log(`${(total / 1024).toFixed(0)} KB written`);
