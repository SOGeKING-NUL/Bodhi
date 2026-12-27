import { CanvasTexture, NoColorSpace, RepeatWrapping, SRGBColorSpace } from "three";
import { PAINT, type setOf } from "../_ui/paint";
import { picture } from "../_ui/people";
import type { Theme } from "../../_theme/useTheme";
import type { Sheet } from "./build";
import { BLIND, KEY_CAPS, KEYS, WINDOW } from "./set";

/* Everything written or patterned in the scene is drawn on a canvas here: no font files, no images. */

type Room = ReturnType<typeof setOf>;
type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;
function paint(w: number, h: number, draw: Draw, read = false) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d", { willReadFrequently: read }); // a sheet that is read back is kept off the graphics card, where reading is slow
  if (c) draw(c, w, h);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/* Surfaces. Each is a grey sheet that a part's own colour is multiplied by, so one sheet serves every colour and every time of day.
   `gain` undoes the sheet's average darkness: the material's colour is set to it, and a textured part is as light as a plain one. */
const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const grey = (v: number, a = 1) => `rgb(${Math.round(v * 255)} ${Math.round(v * 255)} ${Math.round(v * 255)} / ${a})`;
function gain(texture: CanvasTexture) {
  const canvas = texture.image as HTMLCanvasElement, px = canvas.getContext("2d")?.getImageData(0, 0, canvas.width, canvas.height).data;
  if (!px) return;
  let sum = 0, n = 0;
  for (let i = 0; i < px.length; i += 4 * 37) { sum += px[i]; n++; } // one pixel in 37 is plenty for an average
  texture.userData.gain = (n * 255) / sum;
}
/** `flat`: the sheet is one grey all over for now, so its gain is known without reading it back (the floor's is a megabyte). */
function surface(w: number, h: number, draw: Draw, flat?: number) {
  const texture = paint(w, h, draw, true);
  texture.colorSpace = NoColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  if (flat) texture.userData.gain = 1 / flat; else gain(texture);
  return texture;
}

/** Plain paint, and anything else with no pattern. It has a sheet all the same, so that every surface is drawn by one shader. */
export const plainTexture = () => surface(2, 2, (c) => { c.fillStyle = grey(1); c.fillRect(0, 0, 2, 2); }, 1);

/** Paint: limewash. Faint clouds, and over them the brush: long soft strokes laid across each other two ways, close together, so that the wall is even from afar and has a grain near to. */
export const mottleTexture = () => {
  const texture = noise(256, [[3, 0.3], [8, 0.3], [32, 0.2], [64, 0.2]], 0.07, 11), canvas = texture.image as HTMLCanvasElement, c = canvas.getContext("2d"), w = canvas.width, rnd = dice(23);
  if (!c) return texture;
  c.lineCap = "round";
  for (let i = 0; i < 420; i++) {
    const x = rnd() * w, y = rnd() * w, long = 14 + rnd() * 26, lean = (i % 2 ? 0.95 : -0.95) + (rnd() - 0.5) * 0.35, X = Math.cos(lean) * long, Y = Math.sin(lean) * long;
    c.strokeStyle = grey(i % 3 ? 0 : 1, 0.012 + rnd() * 0.03);
    c.lineWidth = 1.5 + rnd() * 3.5;
    for (const dx of [-w, 0, w]) for (const dy of [-w, 0, w]) {
      if (x + dx < -45 || x + dx > w + 45 || y + dy < -45 || y + dy > w + 45) continue; // so that the sheet joins up
      c.beginPath(); c.moveTo(x + dx, y + dy); c.lineTo(x + dx + X, y + dy + Y); c.stroke();
    }
  }
  gain(texture);
  return texture;
};
/** Enamel on pressed steel: the fine orange-peel a spray gun leaves. */
export const peelTexture = () => noise(64, [[16, 0.35], [32, 0.65]], 0.07, 5);
/** Soft noise of several sizes, each `[cells across, weight]`, that joins up at its edges; `depth` is how far below white it goes. */
const noise = (size: number, sizes: number[][], depth: number, seed: number) => surface(size, size, (c, w) => {
  const rnd = dice(seed), img = c.createImageData(w, w), ease = (t: number) => t * t * (3 - 2 * t);
  const fields = sizes.map(([n, weight]) => ({ n, weight, at: Array.from({ length: n * n }, rnd) }));
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    let v = 0;
    for (const { n, weight, at } of fields) {
      const fx = (x / w) * n, fy = (y / w) * n, i = Math.floor(fx), j = Math.floor(fy), u = ease(fx - i), t = ease(fy - j), p = (a: number, b: number) => at[(b % n) * n + (a % n)];
      v += weight * ((p(i, j) * (1 - u) + p(i + 1, j) * u) * (1 - t) + (p(i, j + 1) * (1 - u) + p(i + 1, j + 1) * u) * t);
    }
    img.data.set([255 * (1 - depth + depth * v), 255 * (1 - depth + depth * v), 255 * (1 - depth + depth * v), 255], (y * w + x) * 4);
  }
  c.putImageData(img, 0, 0);
});

/** Wood: grain running along the sheet, some of it fine, a few dark streaks. Every line is drawn three times so the sheet joins up. */
export const grainTexture = () => surface(512, 128, (c, w, h) => {
  const rnd = dice(7);
  c.fillStyle = grey(1);
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 170; i++) {
    const y = rnd() * h, waves = Math.round(rnd() * 3), swing = rnd() * 2.5, phase = rnd() * 6.3;
    c.strokeStyle = grey(0, 0.03 + rnd() * rnd() * 0.17);
    c.lineWidth = 0.6 + rnd() * rnd() * 3.4;
    for (const dy of [-h, 0, h]) {
      c.beginPath();
      for (let x = 0; x <= w; x += 16) c.lineTo(x, y + dy + Math.sin((x / w) * Math.PI * 2 * waves + phase) * swing);
      c.stroke();
    }
  }
  // the pores: short dark dashes along the grain, which the varnish does not fill
  for (let i = 0; i < 700; i++) { c.fillStyle = grey(0, 0.08 + rnd() * 0.2); c.fillRect(rnd() * (w - 14), Math.floor(rnd() * h), 3 + rnd() * 11, 1); }
});

/** Cloth: a plain weave, four threads each way. */
export const weaveTexture = () => surface(32, 32, (c, w) => {
  const q = w / 4;
  c.fillStyle = grey(1);
  c.fillRect(0, 0, w, w);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    c.fillStyle = grey(0, (i + j) % 2 ? 0.17 : 0.03);
    c.fillRect(i * q, j * q, q, q);
  }
  c.fillStyle = grey(0, 0.16);
  for (let i = 0; i < 4; i++) { c.fillRect(i * q, 0, 1, w); c.fillRect(0, i * q, w, 1); }
});

/** Steel and brass: one sweep of light and one of shade across the sheet, which is what a sheen is when there is nothing to reflect. */
export const sheenTexture = () => surface(256, 16, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, w, 0);
  for (const [at, v] of [[0, 0.82], [0.2, 1], [0.3, 0.95], [0.58, 0.74], [0.8, 0.9], [1, 0.82]]) g.addColorStop(at, grey(v));
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  // and the fine lines the roller left in the enamel
  const rnd = dice(5);
  for (let i = 0; i < 70; i++) { c.fillStyle = grey(rnd() > 0.5 ? 1 : 0, 0.05 * rnd()); c.fillRect(rnd() * w, 0, 1 + rnd() * 2, h); }
});

/** The floor is the page's own mosaic (public/tex, drawn by scripts/mosaic.py), with the strips that divide a real one into squares.
    The page has already fetched it. It is drawn in after the first frame; until then the floor is plain. */
export function floorTexture(drawn: () => void) {
  const texture = surface(512, 512, (c, w) => { c.fillStyle = grey(0.8); c.fillRect(0, 0, w, w); }, 0.8);
  const url = /url\(["']?(.+?)["']?\)/.exec(getComputedStyle(document.querySelector(".t-cabin") ?? document.body).getPropertyValue("--b-floor"))?.[1];
  const tile = new Image();
  tile.onload = () => {
    const canvas = texture.image as HTMLCanvasElement, c = canvas.getContext("2d");
    if (!c) return;
    c.drawImage(tile, 0, 0, canvas.width, canvas.height);
    c.strokeStyle = grey(0, 0.2);
    c.lineWidth = 3;
    c.strokeRect(0, 0, canvas.width, canvas.height);
    gain(texture);
    texture.needsUpdate = true;
    drawn();
  };
  if (url) tile.src = url;
  return texture;
}

/** A white block with soft edges, for the shadow under a thing that stands on the floor. It is drawn off the sheet, so that only its blur lands on it. */
export const blobTexture = () => paint(64, 64, (c, w) => {
  c.shadowColor = grey(1);
  c.shadowBlur = 18;
  c.shadowOffsetX = w * 2;
  c.fillRect(w * 0.24 - w * 2, w * 0.24, w * 0.52, w * 0.52);
});

/** How much wider than the window the sheet of sunlight is, so that its soft edge has room. */
export const SUN_EDGE = 0.07;
/** Sunlight through the window: bright through the panes, dark under the bars between them and the blind, and soft, as a shadow is by the time it reaches the floor. */
export const sunTexture = () => paint(256, 128, (c, w, h) => {
  const wide = WINDOW.z1 - WINDOW.z0, tall = WINDOW.y1 - BLIND - WINDOW.y0;
  const x = (z: number) => w * (SUN_EDGE + ((1 - 2 * SUN_EDGE) * z) / wide), y = (up: number) => h * (1 - SUN_EDGE - ((1 - 2 * SUN_EDGE) * up) / tall);
  c.fillStyle = grey(0);
  c.fillRect(0, 0, w, h);
  c.shadowColor = grey(1);
  c.shadowBlur = 5;
  c.shadowOffsetY = h * 2;
  for (let i = 0; i < 4; i++) for (const [y0, y1] of [[0, 0.49], [0.54, tall]]) {
    const z0 = (i * wide) / 4 + 0.025, z1 = ((i + 1) * wide) / 4 - 0.025;
    c.fillRect(x(z0), y(y1) - h * 2, x(z1) - x(z0), y(y0) - y(y1));
  }
});

/** What is outside the window: the sky, then roofs with their water tanks, and by day a tree. Windows are lit separately, because they twinkle.
    The sheet is `wide` by `tall` metres; `roofs` are [from, to, height] in metres from its left and its foot. */
export const viewTexture = (set: Room, roofs: readonly (readonly [number, number, number])[], wide: number, tall: number, day: boolean) => paint(256, 256, (c, w, h) => {
  const x = (m: number) => (m / wide) * w, y = (m: number) => h - (m / tall) * h;
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0.1, set.skyHigh);
  sky.addColorStop(0.45, set.skyLow);
  sky.addColorStop(0.64, set.skyEdge);
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  c.fillStyle = set.skyline;
  roofs.forEach(([from, to, up], i) => {
    c.fillRect(x(from), y(up), x(to) - x(from) + 1, h);
    // a water tank on its stand, a stair head
    if (i % 2) c.fillRect(x(from + 0.08), y(up + 0.13), x(0.16), y(0) - y(0.13));
    else c.fillRect(x(to - 0.2), y(up + 0.07), x(0.12), y(0) - y(0.07));
  });
  if (!day) return;
  c.fillStyle = set.plantLight;
  for (const [m, up, r] of [[wide * 0.1, 0.4, 0.34], [wide * 0.2, 0.62, 0.3], [wide * 0.28, 0.36, 0.3], [wide * 0.02, 0.74, 0.26]]) { c.beginPath(); c.arc(x(m), y(up), x(r), 0, Math.PI * 2); c.fill(); }
});

export interface Fonts { mono: string; display: string; ink: string }
/** The page's own mono family (next/font gives it a generated name) and text colour, once all its fonts have loaded. */
export async function pageFonts(): Promise<Fonts> {
  const root = document.querySelector(".t-cabin") ?? document.body;
  const read = (name: string, fallback: string) => getComputedStyle(root).getPropertyValue(name).trim() || fallback;
  const mono = read("--font-mono", "monospace"), text = read("--font-text", "sans-serif"), display = read("--font-display", "sans-serif");
  await Promise.all([`600 20px ${mono}`, `400 20px ${mono}`, `400 20px ${text}`, `500 20px ${text}`, `700 20px ${display}`].map((f) => document.fonts.load(f).catch(() => [])));
  return { mono, display, ink: read("--text", "white") };
}

/** The lamp's light on the desk: a soft disc. */
export const poolTexture = () => paint(256, 256, (c, w) => {
  const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  g.addColorStop(0, "rgb(255 255 255 / 1)");
  g.addColorStop(0.45, "rgb(255 255 255 / .55)");
  g.addColorStop(1, "rgb(255 255 255 / 0)");
  c.fillStyle = g;
  c.fillRect(0, 0, w, w);
});

/* The pictures: everything in the room that is printed or written, on one sheet, so they are one draw call.
   Only the ink is drawn. The paper is the part the picture lies on, in its own colour. */
const W = 1024, H = 1024;
const where = { plate: [0, 0, 640, 144], cert: [640, 0, 384, 256], clock: [0, 144, 256, 256], calendar: [256, 144, 224, 352], month: [480, 144, 160, 120], resume: [480, 270, 84, 118], sunrise: [640, 262, 190, 280], jaali: [832, 262, 190, 280], hills: [0, 502, 190, 280], keys: [0, 786, 1024, 238] } as const;
export const SHEET: Sheet = { size: [W, H], where };
/** The hour on the wall clock at each time of day. */
const HOUR = { light: 10 + 10 / 60, dusk: 18 + 20 / 60, dark: 21 + 5 / 60 };
const DAYS = 31, FIRST = 2, TODAY = 25; // December 2026 starts on a Tuesday

export const artTexture = (name: string, f: Fonts, set: Room, theme: Theme) => paint(W, H, (c) => {
  /** Draws one picture with its own corner as the origin. */
  const on = (id: keyof typeof where, draw: (w: number, h: number) => void) => { const [x, y, w, h] = where[id]; c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); draw(w, h); c.restore(); };
  const lines = (x: number, y: number, w: number, n: number, step: number, color: string = set.paperLine) => { c.fillStyle = color; for (let i = 0; i < n; i++) c.fillRect(x, y + i * step, w * (0.62 + 0.38 * Math.abs(Math.sin(i * 2.3 + w))), Math.max(2, step * 0.28)); };
  c.textAlign = "center";
  c.textBaseline = "middle";

  // the desk plate: mono caps under a lamp line, as Nameplate draws it
  on("plate", (w, h) => {
    c.fillStyle = set.lamp;
    c.fillRect(0, 0, w, 7);
    c.fillStyle = f.ink;
    c.font = `600 54px ${f.mono}`;
    c.letterSpacing = "8px";
    c.fillText(name.toUpperCase(), w / 2 + 4, h / 2 + 8);
    c.letterSpacing = "0px";
  });

  on("clock", (w) => {
    const r = w / 2, hand = (turns: number, reach: number, width: number, color: string) => {
      c.strokeStyle = color; c.lineWidth = width; c.lineCap = "round"; c.beginPath();
      c.moveTo(r - Math.sin(turns * Math.PI * 2) * reach * 0.18, r + Math.cos(turns * Math.PI * 2) * reach * 0.18);
      c.lineTo(r + Math.sin(turns * Math.PI * 2) * reach, r - Math.cos(turns * Math.PI * 2) * reach);
      c.stroke();
    };
    c.fillStyle = PAINT.ink;
    c.font = `700 30px ${f.display}`;
    for (let n = 1; n <= 12; n++) c.fillText(String(n), r + Math.sin((n / 6) * Math.PI) * r * 0.74, r - Math.cos((n / 6) * Math.PI) * r * 0.74 + 2);
    for (let n = 0; n < 60; n++) { c.save(); c.translate(r, r); c.rotate((n / 30) * Math.PI); c.fillRect(-1, -r * 0.95, n % 5 ? 2 : 4, n % 5 ? 5 : 10); c.restore(); }
    hand(HOUR[theme] / 12, r * 0.46, 9, PAINT.ink);
    hand(HOUR[theme] % 1, r * 0.7, 6, PAINT.ink);
    hand(0.62, r * 0.76, 2, PAINT.rose);
    c.beginPath(); c.arc(r, r, 7, 0, Math.PI * 2); c.fill();
  });

  // the wall calendar: a picture of hills, the month, its dates with the Sundays in red and today ringed
  on("calendar", (w, h) => {
    const top = h * 0.4, cell = (w - 20) / 7;
    c.fillStyle = PAINT.sky; c.fillRect(8, 8, w - 16, top - 8);
    c.fillStyle = set.lamp; c.beginPath(); c.arc(w * 0.7, top * 0.42, 20, 0, Math.PI * 2); c.fill();
    c.fillStyle = PAINT.leaf; c.beginPath(); c.moveTo(8, top); c.lineTo(8, top * 0.7); c.quadraticCurveTo(w * 0.3, top * 0.35, w * 0.6, top * 0.8); c.lineTo(w - 8, top * 0.62); c.lineTo(w - 8, top); c.fill();
    c.fillStyle = set.plant; c.beginPath(); c.moveTo(w * 0.35, top); c.quadraticCurveTo(w * 0.7, top * 0.5, w - 8, top * 0.84); c.lineTo(w - 8, top); c.fill();
    c.fillStyle = PAINT.ink; c.font = `700 22px ${f.display}`; c.fillText("DECEMBER 2026", w / 2, top + 26);
    c.font = `600 19px ${f.mono}`;
    for (let d = 1; d <= DAYS; d++) {
      const col = (FIRST + d - 1) % 7, row = Math.floor((FIRST + d - 1) / 7), x = 10 + cell * (col + 0.5), y = top + 62 + row * 29;
      c.fillStyle = col ? PAINT.ink : PAINT.rose;
      c.fillText(String(d), x, y);
      if (d === TODAY) { c.strokeStyle = PAINT.rose; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y - 1, 15, 0, Math.PI * 2); c.stroke(); }
    }
  });

  on("month", (w, h) => {
    c.fillStyle = PAINT.rose; c.fillRect(0, 0, w, 26);
    c.fillStyle = PAINT.ink; c.font = `700 62px ${f.display}`; c.fillText(String(TODAY), w / 2, h * 0.56);
    c.font = `600 15px ${f.mono}`; c.fillText("FRIDAY", w / 2, h - 13);
    c.fillStyle = set.paper; c.fillText("DECEMBER", w / 2, 14);
  });

  // a certificate: a double border, a heading, lines, a seal with its ribbon, a signature
  on("cert", (w, h) => {
    c.strokeStyle = set.metalDark; c.lineWidth = 6; c.strokeRect(12, 12, w - 24, h - 24);
    c.lineWidth = 1.5; c.strokeRect(24, 24, w - 48, h - 48);
    c.fillStyle = PAINT.ink; c.fillRect(w * 0.27, 52, w * 0.46, 11);
    for (let i = 0; i < 4; i++) { c.fillStyle = set.paperLine; c.fillRect(w * (0.2 + (i % 2) * 0.05), 88 + i * 21, w * (0.6 - (i % 2) * 0.1), 5); }
    c.fillStyle = PAINT.rose; c.beginPath(); c.moveTo(80, 196); c.lineTo(68, 232); c.lineTo(84, 222); c.lineTo(98, 232); c.lineTo(88, 196); c.fill();
    c.fillStyle = set.lamp; c.beginPath(); c.arc(84, 190, 20, 0, Math.PI * 2); c.fill();
    c.strokeStyle = PAINT.ink; c.lineWidth = 2.5; c.beginPath(); c.moveTo(w - 150, 204); c.bezierCurveTo(w - 130, 170, w - 118, 226, w - 96, 196); c.bezierCurveTo(w - 84, 182, w - 70, 208, w - 52, 198); c.stroke();
    c.fillStyle = set.paperLine; c.fillRect(w - 156, 216, 110, 3);
  });

  // the three prints: a sun over water, a lattice, hills one behind another
  const print = (w: number, h: number, ground: string) => { c.fillStyle = ground; c.fillRect(16, 16, w - 32, h - 32); c.beginPath(); c.rect(16, 16, w - 32, h - 32); c.clip(); };
  on("sunrise", (w, h) => {
    print(w, h, PAINT.roseLight);
    c.fillStyle = PAINT.ochre; c.beginPath(); c.arc(w / 2, h * 0.52, w * 0.27, 0, Math.PI * 2); c.fill();
    c.fillStyle = set.walnut; c.fillRect(0, h * 0.56, w, h);
    c.fillStyle = PAINT.ochre; for (let i = 0; i < 6; i++) { const r = w * (0.25 - i * 0.034); c.fillRect(w / 2 - r, h * (0.6 + i * 0.05), r * 2, 5); }
  });
  on("jaali", (w, h) => {
    print(w, h, set.walnut);
    c.strokeStyle = PAINT.bone; c.lineWidth = 4;
    const s = 26.3;
    for (let j = 0; j < 11; j++) for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(16 + i * s, 18 + j * s, s * 0.71, 0, Math.PI * 2); c.stroke(); }
  });
  on("hills", (w, h) => {
    print(w, h, PAINT.bone);
    c.fillStyle = PAINT.rose; c.beginPath(); c.arc(w * 0.66, h * 0.3, 21, 0, Math.PI * 2); c.fill();
    [[0.5, PAINT.sky], [0.62, PAINT.teal], [0.75, set.plant]].forEach(([y, color], i) => { c.fillStyle = color as string; c.beginPath(); c.moveTo(0, h); c.lineTo(0, h * (y as number)); c.bezierCurveTo(w * 0.3, h * ((y as number) - 0.16 + i * 0.12), w * 0.6, h * ((y as number) + 0.12 - i * 0.1), w, h * ((y as number) - 0.05)); c.lineTo(w, h); c.fill(); });
  });
  // the letters on the laptop's keys
  on("keys", (w, h) => {
    const k = w / (KEYS.x * 2), kz = h / (KEYS.z1 - KEYS.z0);
    c.fillStyle = PAINT.bone;
    for (const { x, z, d, label } of KEY_CAPS) {
      c.font = `600 ${label.length > 1 ? 15 : 25}px ${f.display}`;
      if (label) c.fillText(label, (x + KEYS.x) * k, (z - KEYS.z0) * kz + (d ? 1 : 0));
    }
  });
  on("resume", (w) => {
    c.fillStyle = PAINT.ink; c.fillRect(8, 10, w * 0.5, 6);
    lines(8, 24, w - 16, 3, 7);
    c.fillStyle = PAINT.ink; c.fillRect(8, 52, w * 0.3, 4);
    lines(8, 62, w - 16, 6, 7);
  });
});

/** A screen of code, for the picture of the laptop turned to you: lines, two of them marked. */
export const codeTexture = (set: Room) => paint(320, 200, (c, w, h) => {
  c.fillStyle = set.screen;
  c.fillRect(0, 0, w, h);
  [[20, 0.36], [20, 0.62], [40, 0.4], [40, 0.66], [40, 0.3], [20, 0.5], [40, 0.58], [20, 0.24]].forEach(([x, share], i) => {
    c.fillStyle = set.codeLine;
    c.fillRect(x, 24 + i * 21, w * share, 7);
    if (i === 1 || i === 4) { c.fillStyle = set.lamp; c.fillRect(x + w * share + 10, 24 + i * 21, 34, 7); }
  });
  c.fillStyle = set.paperLine;
  c.fillRect(0, h - 4, w, 4);
});

/** Priya as she stands beside what she says in the mock: her body and her head, or nothing if they do not come. (The mock may not have asked for them yet.) */
export const standing = () => Promise.all(["stand-body", "stand-head"].map(async (view) => { const i = new Image(); i.src = picture("priya", view); await i.decode(); return i; })).catch(() => []);

/** The laptop screen: the DOM mock that takes over from it, copied word by word from where the browser has put it.
    So the two lie exactly on top of each other when one fades into the other, at any width. A tall mock (phones) is cut off at the bottom. */
export const screenTexture = (mock: Element, figure: HTMLImageElement[], small = false) => paint(small ? 800 : 1600, small ? 500 : 1000, (c, w, h) => { // a phone's screen needs a quarter of the pixels
  const box = mock.getBoundingClientRect(), k = w / box.width;
  c.fillStyle = getComputedStyle(mock).backgroundColor;
  c.fillRect(0, 0, w, h);
  c.scale(k, k);
  c.translate(-box.left, -box.top);
  const line = (color: string, x: number, y: number, dx: number, dy: number) => { c.fillStyle = color; c.fillRect(x, y, dx, dy); };

  for (const el of mock.querySelectorAll<HTMLElement>("*:not(svg *)")) {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    if (!r.width || !r.height) continue;
    if (el.tagName === "svg") {
      const lit = el.querySelector(".c-fig"); // at dusk and at night the page dims her pictures
      if (lit) c.filter = getComputedStyle(lit).filter;
      const [body, head] = figure, tilt = el.querySelector(".c-peg-head"), u = r.width / 64;
      if (body) c.drawImage(body, r.left, r.top, r.width, r.height);
      if (head) { // it is tilted on the neck, which is at 32, 29.4 in the picture's box of 64 by 104 (Peg.tsx)
        const { a: ta, b: tb, c: tc, d: td } = new DOMMatrix(tilt ? getComputedStyle(tilt).transform : "none");
        c.save();
        c.translate(r.left + 32 * u, r.top + 29.4 * u);
        c.transform(ta, tb, tc, td, 0, 0);
        c.drawImage(head, -32 * u, -29.4 * u, r.width, r.height);
        c.restore();
      }
      c.filter = "none";
      continue;
    }
    if (parseFloat(s.borderBottomWidth)) line(s.borderBottomColor, r.left, r.bottom - 1, r.width, 1);
    if (parseFloat(s.borderTopWidth)) line(s.borderTopColor, r.left, r.top, r.width, 1);
    if (parseFloat(s.borderRightWidth)) line(s.borderRightColor, r.right - 1, r.top, 1, r.height);

    c.fillStyle = s.color;
    c.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    c.letterSpacing = s.letterSpacing === "normal" ? "0px" : s.letterSpacing;
    const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = c.measureText("x");
    const write = (text: string, x: number, top: number, height: number) => c.fillText(text, x, top + (height - up - down) / 2 + up);
    if (el instanceof HTMLTextAreaElement) {
      const step = parseFloat(s.lineHeight);
      el.value.split("\n").forEach((text, i) => write(text, r.left + parseFloat(s.paddingLeft), r.top + parseFloat(s.paddingTop) + i * step, step));
    } else for (const node of el.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE) continue;
      const range = document.createRange();
      for (const { 0: word, index } of (node.nodeValue ?? "").matchAll(/\S+/g)) {
        range.setStart(node, index);
        range.setEnd(node, index + word.length);
        const at = range.getBoundingClientRect();
        write(s.textTransform === "uppercase" ? word.toUpperCase() : word, at.left, at.top, at.height);
      }
    }
  }
});
