// Shoots the phones' film of the opening scene and writes it, finished, into public/film/:
//   node scripts/film/shoot.mjs --tools <folder with playwright installed> [--base http://localhost:3210] [--raw <folder>] [--sharp 1.7] [light] [dusk] [dark]
// Run it again whenever the room, the timeline, the editor panel or Priya changes; name a time of day to shoot only that one.
// The client does not depend on Playwright, so say where one is (any folder whose node_modules has it; if that folder has a slot.mjs, it is used to
// wait for a turn, as other screenshot tools do). It needs Chrome, a server with the studio's pages (the dev server, or a build made with NEXT_PUBLIC_STUDIO=1) and Python with Pillow and numpy.
// The page /studio/film draws the live scene, on its best tier, at the moments that page's plan.ts asks for; the pictures go to a folder of their own
// as PNG (--raw keeps them; --sharp is how many film pixels there are to a CSS pixel on a phone 390 wide), and pack.py cuts them up, compresses them and writes the film's files.
// Do not save files of the scene meanwhile: the dev server would reload the page, and that time of day is shot again from the start.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const args = process.argv.slice(2), flag = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args.splice(i, 2)[1]; };
const tools = flag("--tools"), base = flag("--base", "http://localhost:3210"), kept = flag("--raw"), SHARP = Number(flag("--sharp", 1.7)), TIMES = ["light", "dusk", "dark"], times = args.length ? args : TIMES;
if (!tools || times.some((t) => !TIMES.includes(t))) { console.error("usage: node scripts/film/shoot.mjs --tools <folder with playwright> [--base address] [--raw folder] [light] [dusk] [dark]"); process.exit(2); }
if (existsSync(join(tools, "slot.mjs"))) await import(pathToFileURL(join(tools, "slot.mjs")));
const { chromium } = createRequire(join(tools, "package.json"))("playwright");

const raw = kept ?? mkdtempSync(join(tmpdir(), "film-"));
const browser = await chromium.launch({ channel: "chrome", args: ["--ignore-gpu-blocklist", "--enable-gpu", "--use-angle=d3d11"] });
process.on("exit", () => { if (!kept) rmSync(raw, { recursive: true, force: true }); });

/** Cuts up and compresses one time of day, in a process of its own, while the next is being shot. */
const pack = (time) => new Promise((done) => spawn("python", [fileURLToPath(new URL("pack.py", import.meta.url)), raw, fileURLToPath(new URL("../../public/film/", import.meta.url)), time], { stdio: "inherit" }).on("exit", (code) => done(code ?? 1)));
async function shoot(time) {
  const dir = join(raw, time), page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  try {
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    await page.goto(`${base}/studio/film?theme=${time}`, { waitUntil: "load", timeout: 120000 });
    await page.waitForFunction(() => !!window.__film, null, { timeout: 120000 });
    const takes = await page.evaluate(() => window.__film.plan()), started = Date.now(), waiting = [...takes.entries()];
    // four at a time: while one picture is being written, the next is drawn
    await Promise.all(Array.from({ length: 4 }, async () => {
      for (let one; (one = waiting.shift()); ) {
        const [i, take] = one;
        // the picture's corner and size on the film's plane, in whole pixels, so that a patch and its plate share one grid
        const scale = Math.round(take.k * SHARP), [x0, y0, x1, y1] = take.rect.map((n, j) => (j < 2 ? Math.floor(n * scale) : Math.ceil(n * scale)));
        Object.assign(take, { scale, x: x0, y: y0, w: x1 - x0, h: y1 - y0, file: `${i}.png` });
        const url = await page.evaluate(([p, rect, w, h, t]) => window.__film.shoot(p, rect, w, h, t), [take.p, [x0, y0, x1, y1].map((n) => n / scale), take.w, take.h, take.t]);
        writeFileSync(join(dir, take.file), Buffer.from(url.slice(url.indexOf(",") + 1), "base64"));
      }
    }));
    writeFileSync(join(dir, "takes.json"), JSON.stringify(takes));
    console.log(`${time}: ${takes.length} pictures shot in ${Math.round((Date.now() - started) / 1000)} s`);
  } finally { await page.close(); }
}
const packed = [], began = Date.now();
for (const time of times) {
  // the dev server reloads the page when someone saves a file: that time of day is then shot again from its first picture
  for (let left = 4; ; left--) {
    try { await shoot(time); break; } catch (e) { if (!left) throw e; console.log(`${time}: ${e.message.split("\n")[0]}; again`); }
  }
  packed.push(pack(time));
}
await browser.close();
const codes = await Promise.all(packed);
console.log(`done in ${Math.round((Date.now() - began) / 1000)} s`);
process.exit(Math.max(...codes));
