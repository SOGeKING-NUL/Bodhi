import { CanvasTexture, SRGBColorSpace } from "three";
import { PAINT } from "../_ui/paint";
import AT from "./landmarks.json";
import { blend, EYE_WHITE, type Look } from "./tones";

/* The paint on a face. The form is clay (see scripts/people/head.mjs): lids, brow ridge, nose, lips. What is painted is
   only what a figurine painter would add with a fine brush: the eye inside its lids, the lash line, brows, lip colour.
   It is drawn once on a canvas, in the head's own metres, on a ground of the skin's paint, and the shader lays it over
   the front of the head. Four faces share one sheet so a look can change in a frame. */

export type Face = "calm" | "speak" | "think" | "blink";
/** Three ways to paint the eyes, for the owner to choose between. See TREATMENTS. */
export type Treatment = "sculpted" | "painted" | "quiet";
export const TREATMENTS: { id: Treatment; letter: string; name: string; differs: string }[] = [
  { id: "sculpted", letter: "A", name: "Sculpted", differs: "Lids, brow and lips are clay. Paint adds only a small eye with its white, the lash line, brows and lip colour." },
  { id: "painted", letter: "B", name: "Painted", differs: "The lids are left smooth and the whole eye is paint: larger and brighter, nearer to a traditional doll." },
  { id: "quiet", letter: "C", name: "Quiet", differs: "The same clay as A, with dark eyes that have no white. The softest of the three, and the clearest when small." },
];
/** The one used wherever nobody has chosen. */
export const TREATMENT: Treatment = "sculpted";

/** x, y, width, height of the picture on the head, measured from the neck joint. */
export const FACE_RECT = AT.rect as [number, number, number, number];
/** Where each face is on the sheet: column, and row counted from the bottom. */
export const FACE_CELL: Record<Face, readonly [number, number]> = { calm: [0, 1], speak: [1, 1], think: [0, 0], blink: [1, 0] };

const CELL = 512;
/** Half the width of an eye. The lids' edges are the two curves the sculpt uses: 0.0088 - 12.5x² above and 9.7x² - 0.0068 below. */
const W = 0.0265;
type Pen = CanvasRenderingContext2D;
const LASH = "#231815", RED = "#B24A5C", BROWN = "#9A5446";
/** How much larger than the family's eye hers is, and his. The same numbers shape the lids in scripts/people/cast.mjs. */
const HERS = 1.13, HIS = 0.95;

const upper = (c: Pen) => { c.moveTo(-W, 0); c.quadraticCurveTo(0, 0.0176, W, 0); };
const almond = (c: Pen) => { c.beginPath(); upper(c); c.quadraticCurveTo(0, -0.0136, -W, 0); c.closePath(); };
const dot = (c: Pen, x: number, y: number, r: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };

function eye(c: Pen, side: 1 | -1, look: Look, face: Face, how: Treatment) {
  const doll = how === "painted", shade = blend(look.skin, PAINT.ink, 0.55);
  c.save();
  c.translate(side * AT.eye[0], AT.eye[1]);
  c.scale(side, 1); // +x is now towards the ear
  c.lineCap = c.lineJoin = "round";

  // brows: thick by the nose and fine at the tail. Hers are fine, arched and a little higher over a larger eye; his are heavy, low and nearly straight
  c.save();
  c.translate(0, (doll ? 0.007 : 0) + (face === "think" ? 0.003 : 0) + (look.lady ? 0.0024 : -0.0018));
  c.translate(0, 0.034); c.rotate(look.lady ? 0.05 : -0.06); c.scale(1, look.lady ? 0.84 : 1.28); c.translate(0, -0.034);
  c.fillStyle = blend(look.hair, look.skin, 0.14);
  c.globalAlpha = how === "quiet" ? 0.8 : 0.94;
  c.beginPath(); c.moveTo(-0.0275, 0.0262); c.quadraticCurveTo(-0.0305, 0.03, -0.0265, 0.0338);
  c.quadraticCurveTo(-0.006, 0.0408, 0.014, 0.0392); c.quadraticCurveTo(0.027, 0.037, 0.0365, 0.0296);
  c.quadraticCurveTo(0.025, 0.0338, 0.012, 0.0338); c.quadraticCurveTo(-0.008, 0.0322, -0.0275, 0.0262); c.fill();
  c.restore();

  c.rotate(0.07); // the outer corner sits a little higher
  c.scale(look.lady ? HERS : HIS, look.lady ? HERS : HIS); // as the lids are sculpted: see `eye` in scripts/people/cast.mjs
  if (doll) c.scale(1.3, 1.42);
  if (face === "blink") {
    c.strokeStyle = LASH; c.lineWidth = 0.0026;
    c.beginPath(); c.moveTo(-W, 0); c.quadraticCurveTo(0, -0.0098, W, 0); c.stroke();
    c.restore();
    return;
  }
  // the eye inside its lids. Both look the same way, so nothing below is mirrored: `side` undoes the flip.
  const [ix, iy] = face === "think" ? [side * 0.0048, 0.0042] : [side * -0.0004, 0.0016];
  const iris = blend("#3A2418", look.hair, 0.35);
  c.save();
  almond(c); c.clip();
  c.fillStyle = how === "quiet" ? iris : doll ? EYE_WHITE : blend(EYE_WHITE, look.skin, 0.16);
  c.fillRect(-0.03, -0.02, 0.06, 0.04);
  if (how === "quiet") {
    // no white: the whole eye is the iris, lighter along the lower lid where the light gets in
    c.globalAlpha = 0.5; c.fillStyle = blend(iris, PAINT.ochre, 0.5); c.beginPath(); c.ellipse(ix, -0.0085, 0.019, 0.0062, 0, 0, 7); c.fill(); c.globalAlpha = 1;
    dot(c, ix, iy, 0.0045, PAINT.ink);
  } else {
    dot(c, ix, iy, 0.0096, iris);
    c.globalAlpha = 0.55; dot(c, ix, iy - 0.0027, 0.0062, blend(iris, PAINT.ochre, 0.42)); c.globalAlpha = 1; // light pooled low in the iris
    dot(c, ix, iy, 0.0041, PAINT.ink);
  }
  dot(c, ix - side * 0.0031, iy + 0.0034, how === "quiet" ? 0.0026 : 0.0019, EYE_WHITE); // one highlight, on the lamp's side
  c.globalAlpha = 0.24; c.strokeStyle = PAINT.ink; c.lineWidth = 0.0052; c.beginPath(); upper(c); c.stroke(); // the lid's shadow on the eye
  c.restore();

  const heavy = look.lady || doll;
  c.strokeStyle = LASH; c.lineWidth = heavy ? 0.0033 : 0.0019;
  c.beginPath(); upper(c); c.stroke();
  if (heavy) { c.lineWidth = 0.0017; c.beginPath(); c.moveTo(W - 0.001, 0.0004); c.quadraticCurveTo(W + 0.003, 0.001, W + 0.0048, 0.0034); c.stroke(); } // kajal, drawn out a little
  c.globalAlpha = heavy ? 0.42 : 0.3; c.strokeStyle = heavy ? LASH : shade; c.lineWidth = 0.0011;
  c.beginPath(); c.moveTo(W, 0); c.quadraticCurveTo(0.0185, -0.0062, 0.0075, -0.0064); c.stroke(); // the lower lid, only its outer third
  if (!doll) { c.globalAlpha = 0.26; c.strokeStyle = shade; c.lineWidth = 0.0013; c.beginPath(); c.moveTo(-0.023, 0.007); c.quadraticCurveTo(0.002, 0.0238, 0.028, 0.006); c.stroke(); } // the fold of the lid
  c.restore();
}

function mouth(c: Pen, look: Look, face: Face, how: Treatment) {
  const low = look.lady ? blend(look.skin, RED, 0.62) : blend(look.skin, BROWN, 0.42), up = blend(low, PAINT.ink, 0.16);
  const open = face === "speak" ? 0.0062 : 0;
  c.save();
  c.translate(0, AT.mouth);
  c.lineCap = c.lineJoin = "round";
  c.scale(1.16, look.lady ? 1.18 : 0.86); // her lips are fuller, as they are sculpted
  if (open) { c.fillStyle = blend(PAINT.ink, low, 0.22); c.beginPath(); c.ellipse(0, -0.0018, 0.0175, 0.0062, 0, 0, 7); c.fill(); } // mid-word
  c.globalAlpha = how === "quiet" ? 0.72 : 1;
  c.fillStyle = low;
  c.beginPath(); c.moveTo(-0.0275, 0.0038 - open * 0.3); c.quadraticCurveTo(0, -0.0038 - open * 1.5, 0.0275, 0.0038 - open * 0.3);
  c.quadraticCurveTo(0.0225, -0.0165 - open, 0, -0.0172 - open); c.quadraticCurveTo(-0.0225, -0.0165 - open, -0.0275, 0.0038 - open * 0.3); c.fill();
  c.fillStyle = up;
  c.beginPath(); c.moveTo(-0.0275, 0.0038); c.quadraticCurveTo(-0.018, 0.0108, -0.009, 0.0132); c.quadraticCurveTo(-0.004, 0.0128, 0, 0.0106);
  c.quadraticCurveTo(0.004, 0.0128, 0.009, 0.0132); c.quadraticCurveTo(0.018, 0.0108, 0.0275, 0.0038); c.quadraticCurveTo(0, -0.0038, -0.0275, 0.0038); c.fill();
  c.globalAlpha = 1;
  if (!open) { c.strokeStyle = blend(low, PAINT.ink, 0.62); c.lineWidth = 0.0014; c.beginPath(); c.moveTo(-0.0285, 0.0042); c.quadraticCurveTo(0, -0.0042, 0.0285, 0.0042); c.stroke(); }
  c.globalAlpha = 0.16; c.fillStyle = EYE_WHITE; c.beginPath(); c.ellipse(-0.003, -0.0082 - open, 0.009, 0.0028, 0, 0, 7); c.fill(); // the lower lip catches the light
  c.restore();
}

/** A soft patch of paint: full in the middle, nothing at r. */
function wash(c: Pen, x: number, y: number, r: number, colour: string, alpha: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, r), a = Math.round(alpha * 255).toString(16).padStart(2, "0");
  g.addColorStop(0, colour + a); g.addColorStop(1, colour + "00");
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}

function skinPaint(c: Pen, look: Look) {
  const warm = blend(look.skin, "#C8554F", 0.55), shade = blend(look.skin, PAINT.ink, 0.6);
  for (const side of [1, -1]) {
    wash(c, side * 0.074, 0.162, 0.044, warm, look.lady ? 0.3 : 0.12);
    c.save(); c.globalAlpha = 0.5; c.fillStyle = shade; c.beginPath(); c.ellipse(side * 0.0105, AT.nose - 0.0128, 0.0042, 0.0021, side * 0.3, 0, 7); c.fill(); c.restore(); // nostrils, only hinted
  }
  if (look.stubble) {
    // a day's growth: a shadow along the jaw and over the lip, then the grain of it
    const beard = blend(look.hair, look.skin, 0.2);
    for (const [x, y, r] of [[0, 0.066, 0.065], [-0.055, 0.09, 0.058], [0.055, 0.09, 0.058], [0, 0.141, 0.03], [-0.085, 0.118, 0.05], [0.085, 0.118, 0.05]]) wash(c, x, y, r, beard, 0.2);
    c.fillStyle = beard; c.globalAlpha = 0.3;
    for (let i = 0; i < 900; i++) {
      // a fixed scatter: the same face every time
      const u = (Math.sin(i * 12.9898) * 43758.5453) % 1, v = (Math.sin(i * 78.233) * 12543.1297) % 1;
      const x = u * 0.115, y = 0.04 + Math.abs(v) * 0.115;
      // thinner towards the cheeks, none on the lips
      if ((y - 0.1) / 0.055 > Math.abs((Math.sin(i * 3.7) * 9301.7) % 1) || (Math.abs(x) < 0.033 && Math.abs(y - AT.mouth + 0.002) < 0.018)) continue;
      c.fillRect(x, y, 0.0011, 0.0011);
    }
    c.globalAlpha = 1;
  }
  if (look.bindi) dot(c, 0, AT.bindi, 0.0043, blend(PAINT.rose, PAINT.ink, 0.42));
}

const made = new Map<string, CanvasTexture>();
/** One sheet per look and treatment, shared by every figurine of that person on the page and kept for its life. */
export function faceTexture(look: Look, how: Treatment = TREATMENT) {
  const key = JSON.stringify(look) + how;
  const kept = made.get(key);
  if (kept) return kept;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = CELL * 2;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("no 2d canvas");
  c.fillStyle = look.skin;
  c.fillRect(0, 0, CELL * 2, CELL * 2);
  const [x0, y0, w] = FACE_RECT, s = CELL / w;
  for (const [face, [col, up]] of Object.entries(FACE_CELL) as [Face, readonly [number, number]][]) {
    c.save();
    c.beginPath(); c.rect(col * CELL, (1 - up) * CELL, CELL, CELL); c.clip(); // nothing runs over into the next face
    c.translate(col * CELL, (2 - up) * CELL); // the cell's bottom left corner
    c.scale(s, -s);
    c.translate(-x0, -y0);
    skinPaint(c, look);
    for (const side of [1, -1] as const) eye(c, side, look, face, how);
    mouth(c, look, face, how);
    c.restore();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  made.set(key, texture);
  return texture;
}
