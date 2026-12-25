// Takes the pictures that stand in for the figurines wherever nothing turns:
//   node scripts/people/pictures.mjs --tools <folder with playwright installed> [who] [--base http://localhost:3210]
// The client does not depend on Playwright, so say where one is (any folder whose node_modules has it; if that folder
// has a slot.mjs, it is used to wait for a turn, as the lab's screenshot tools do). The dev server must be running:
// each picture is the page /lab/cabin/people/shot, drawn by the same meshes and shader as the 3D scene, on a clear ground.
// Writes WebP files into public/people/pic/ and their sizes into public/people/pic/sizes.json.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const args = process.argv.slice(2), flag = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args.splice(i, 2)[1]; };
const tools = flag("--tools"), base = flag("--base", "http://localhost:3210"), only = args[0];
if (!tools) { console.error("say where Playwright is: --tools <folder>"); process.exit(2); }
if (existsSync(join(tools, "slot.mjs"))) await import(pathToFileURL(join(tools, "slot.mjs")));
const { chromium } = createRequire(join(tools, "package.json"))("playwright");

const OUT = fileURLToPath(new URL("../../public/people/pic/", import.meta.url));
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
const browser = await chromium.launch({ args: ["--enable-webgl", "--ignore-gpu-blocklist", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 900, height: 800 } });
let failed = 0;
for (const [name, query] of jobs) {
  if (only && !name.startsWith(only)) continue;
  try {
    await page.goto(`${base}/lab/cabin/people/shot?${query}`, { waitUntil: "load", timeout: 90000 });
    await page.waitForFunction("window.__ready === true", null, { timeout: 60000 });
    const bytes = Buffer.from((await page.evaluate(() => window.__shot())).split(",")[1], "base64");
    if (bytes.length < 400) throw new Error("the picture is empty");
    writeFileSync(`${OUT}${name}.webp`, bytes);
    sizes[name] = bytes.length;
    console.log(`${name}: ${(bytes.length / 1024).toFixed(1)} KB`);
  } catch (e) { failed++; console.error(`${name}: ${String(e).slice(0, 160)}`); }
}
await browser.close();
writeFileSync(sizesFile, JSON.stringify(sizes, null, 1));
console.log(`${Object.keys(sizes).length} pictures, ${(Object.values(sizes).reduce((a, b) => a + b, 0) / 1024).toFixed(0)} KB in all${failed ? `, ${failed} failed` : ""}`);
process.exit(failed ? 1 : 0);
