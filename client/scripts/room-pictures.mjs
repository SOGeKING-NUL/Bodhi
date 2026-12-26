// Takes the backdrop pictures that stand behind the flat scenes (DeskScene: the desk from the candidate's chair; TableScene: the round table from above):
//   node scripts/room-pictures.mjs --tools <folder with playwright installed> [--base http://localhost:3210] [--gpu] [name]
// The client does not depend on Playwright, so say where one is (any folder whose node_modules has it; if that folder has a slot.mjs,
// it is used to wait for a turn, as the lab's screenshot tools do). The dev server must be running: each picture is the page
// /lab/cabin/room, the same 3D room as the landing's opening scene, held still, in each time of day, in the Kajal colours.
// --gpu draws with the machine's graphics card instead of in software (quicker; the pictures are the same).
// Writes WebP files into public/room/ and their sizes into public/room/sizes.json.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const args = process.argv.slice(2), flag = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args.splice(i, 2)[1]; };
const tools = flag("--tools"), base = flag("--base", "http://localhost:3210"), gpu = args.includes("--gpu") && args.splice(args.indexOf("--gpu"), 1), only = args[0];
if (!tools) { console.error("say where Playwright is: --tools <folder>"); process.exit(2); }
if (existsSync(join(tools, "slot.mjs"))) await import(pathToFileURL(join(tools, "slot.mjs")));
const { chromium } = createRequire(join(tools, "package.json"))("playwright");

const OUT = fileURLToPath(new URL("../public/room/", import.meta.url));
/** name, the page's query, WebP quality, pixels for each unit of the scene. The desk is the big one, so it is saved a little smaller than it is drawn. */
const PICTURES = [["desk", "view=desk&layer=room", 0.8, 1.6], ["laptop-theirs", "view=desk&layer=theirs", 0.86, 2], ["laptop-yours", "view=desk&layer=yours", 0.86, 2], ["table", "view=table", 0.82, 1.6]];
const TIMES = ["light", "dusk", "dark"];

mkdirSync(OUT, { recursive: true });
const sizesFile = OUT + "sizes.json", sizes = existsSync(sizesFile) ? JSON.parse(readFileSync(sizesFile, "utf8")) : {};
const browser = await chromium.launch({ args: ["--enable-webgl", "--ignore-gpu-blocklist", ...(gpu ? ["--use-angle=d3d11", "--enable-gpu"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
let failed = 0;
for (const [kind, query, quality, scale] of PICTURES) for (const time of TIMES) {
  const name = `${kind}-${time}`;
  if (only && !name.startsWith(only)) continue;
  try {
    await page.goto(`${base}/lab/cabin/room?${query}&theme=${time}&palette=kajal`, { waitUntil: "load", timeout: 120000 });
    await page.waitForFunction("window.__roomReady === true", null, { timeout: 90000 });
    const bytes = Buffer.from((await page.evaluate(([q, s]) => window.__roomShot(q, s), [quality, scale])).split(",")[1], "base64");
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
