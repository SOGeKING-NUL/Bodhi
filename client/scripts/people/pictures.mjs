// Takes the pictures that stand in for the figurines wherever nothing turns:
//   node scripts/people/pictures.mjs --tools <folder with playwright installed> [who ...] [--base http://localhost:3210] [--to <folder>] [--gpu]
// The client does not depend on Playwright, so say where one is (any folder whose node_modules has it; if that folder
// has a slot.mjs, it is used to wait for a turn, as the lab's screenshot tools do). The dev server must be running:
// each picture is the page /lab/cabin/people/shot, drawn by the same meshes and shader as the 3D scene, on a clear ground.
// One page is opened for each view, and everyone is changed in it: no new page and no new shaders for each picture.
// Writes WebP files into public/people/pic/, their sizes into sizes.json beside them, and a version for their addresses into
// app/lab/cabin/_ui/pictures.json (see picture() in _ui/people.ts). With --to they go to that folder instead, to look at first, and nothing else is written.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const args = process.argv.slice(2), flag = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args.splice(i, 2)[1]; };
const tools = flag("--tools"), base = flag("--base", "http://localhost:3210"), to = flag("--to"), gpu = args.includes("--gpu"), only = args.filter((a) => a !== "--gpu");
if (!tools) { console.error("say where Playwright is: --tools <folder>"); process.exit(2); }
if (existsSync(join(tools, "slot.mjs"))) await import(pathToFileURL(join(tools, "slot.mjs")));
const { chromium } = createRequire(join(tools, "package.json"))("playwright");

const OUT = to ? to.replace(/[\\/]*$/, "/") : fileURLToPath(new URL("../../public/people/pic/", import.meta.url));
const VERSION = fileURLToPath(new URL("../../app/lab/cabin/_ui/pictures.json", import.meta.url));
const EVERYONE = ["priya", "rajesh", "arjun", "meenakshi", "moderator", "aarav", "kabir", "dev", "meera", "ananya", "sana"];
const AT_A_DESK = EVERYONE.slice(0, 4);
/** How the head is held for each thing an interviewer can be doing. Speaking is the calm head with the mouth open, so the two can be shown in turn. */
const HEADS = { calm: "", speak: "&face=speak&nod=0.02", listen: "&tilt=0.085&turn=0.07", think: "&face=think&turn=-0.14&tilt=-0.05&nod=-0.05" };

const jobs = [];
for (const who of EVERYONE) {
  jobs.push([`${who}-stand-body`, `who=${who}&view=stand&layer=body`], [`${who}-stand-head`, `who=${who}&view=stand&layer=head`], [`${who}-top`, `who=${who}&view=top`]);
  if (AT_A_DESK.includes(who)) {
    jobs.push([`${who}-desk-body`, `who=${who}&view=desk&layer=body`]);
    for (const [name, held] of Object.entries(HEADS)) jobs.push([`${who}-desk-${name}`, `who=${who}&view=desk&layer=head${held}`]);
  }
}

mkdirSync(OUT, { recursive: true });
const sizesFile = OUT + "sizes.json", sizes = existsSync(sizesFile) ? JSON.parse(readFileSync(sizesFile, "utf8")) : {};
// --gpu draws on this computer's graphics chip (Windows): several times faster than in software
const browser = await chromium.launch({ args: ["--enable-webgl", "--ignore-gpu-blocklist", ...(gpu ? ["--enable-gpu", "--use-angle=d3d11"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])] });
const page = await browser.newPage({ viewport: { width: 900, height: 800 } });
let failed = 0, open = "", before = Buffer.alloc(0), t0 = Date.now();
const viewOf = (query) => new URLSearchParams(query).get("view"), wanted = jobs.filter(([name]) => !only.length || only.some((o) => name.startsWith(o)));
for (const [name, query] of wanted.sort((a, b) => (viewOf(a[1]) < viewOf(b[1]) ? -1 : viewOf(a[1]) > viewOf(b[1]) ? 1 : 0))) {
  try {
    const asked = new URLSearchParams(query).toString();
    if (viewOf(query) !== open) await page.goto(`${base}/lab/cabin/people/shot?${asked}`, { waitUntil: "load", timeout: 90000 });
    else await page.evaluate((q) => history.pushState(null, "", "?" + q), asked);
    open = viewOf(query);
    await page.waitForFunction((q) => window.__shown === q, asked, { timeout: 60000 });
    // taken until two in a row are the same, and neither an empty ground nor the picture before this one: a frame can come late on a busy computer
    let bytes = Buffer.alloc(0);
    for (let i = 0; ; i++) {
      const next = Buffer.from((await page.evaluate(() => window.__shot())).split(",")[1], "base64");
      if (next.length > 2500 && next.equals(bytes) && !next.equals(before)) break;
      if (i > 40) throw new Error("the picture is empty, or does not settle");
      bytes = next;
      await page.waitForTimeout(120);
    }
    before = bytes;
    writeFileSync(`${OUT}${name}.webp`, bytes);
    sizes[name] = bytes.length;
    console.log(`${name}: ${(bytes.length / 1024).toFixed(1)} KB`);
  } catch (e) { failed++; open = ""; console.error(`${name}: ${String(e).slice(0, 160)}`); }
}
await browser.close();
writeFileSync(sizesFile, JSON.stringify(sizes, null, 1));
if (!to) {
  const all = createHash("sha1");
  for (const name of Object.keys(sizes).sort()) all.update(readFileSync(`${OUT}${name}.webp`));
  writeFileSync(VERSION, `{ "version": "${all.digest("hex").slice(0, 8)}" }\n`);
}
console.log(`${Object.keys(sizes).length} pictures, ${(Object.values(sizes).reduce((a, b) => a + b, 0) / 1024).toFixed(0)} KB in all${failed ? `, ${failed} failed` : ""}, ${Math.round((Date.now() - t0) / 1000)} s`);
process.exit(failed ? 1 : 0);
