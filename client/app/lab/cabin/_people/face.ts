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

/* ---------- the softer faces ----------
   The paint for a woman's head sculpted as `her` in scripts/people/head.mjs: a look that has `soft`. Her measures come from
   landmarks.json (`hers`), the same numbers her lids and lips were sculpted with. What is different from the paint above:
   - nothing has a hard edge: brows, lips and lashes are laid down soft, as a loaded brush leaves them;
   - the eye is open but at rest: the upper lid rests on the iris and the lower lid touches it, so no white shows above or below (that is a stare);
   - the lash line lies on the lid and is thickest over the outer third, with no wing;
   - the brow stands well clear of the lid, begins softly away from the nose, rises to a peak over the outer edge of the iris and comes down to a
     fine tail that ends lower than it began: across a desk, from a little above, a tail rides up, and inner ends that are the lowest point are a frown;
   - the lips are her own colour, only a little deeper than her skin, with no outline; the line between them is one shallow curve that rises to
     the corners, and the lower lip is fullest in the middle and gone before the corner.
   Only the sculpted treatment is painted. */
type Soft = NonNullable<Look["soft"]>;
const rgba = (hex: string, a: number) => `rgba(${[0, 1, 2].map((i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)).join(",")},${a})`;
/** Further than the sheet is wide, in texels. */
const FAR = 4096;
/** Paint with a soft edge: what `draw` fills or strokes is laid down as its own shadow, blurred over `blur` texels, and the hard shape itself falls off the sheet. */
function softly(c: Pen, colour: string, blur: number, draw: () => void) {
  const m = c.getTransform();
  c.save();
  c.setTransform(m.a, m.b, m.c, m.d, m.e - FAR, m.f);
  c.shadowColor = colour; c.shadowBlur = blur; c.shadowOffsetX = FAR;
  c.fillStyle = c.strokeStyle = "#000";
  draw();
  c.restore();
}
/** The shape between two edges, each a height at x, from x0 to x1. */
function between(c: Pen, x0: number, x1: number, top: (x: number) => number, bottom: (x: number) => number) {
  const n = 48, at = (i: number) => x0 + ((x1 - x0) * i) / n;
  c.beginPath();
  for (let i = 0; i <= n; i++) c.lineTo(at(i), top(at(i)));
  for (let i = n; i >= 0; i--) c.lineTo(at(i), bottom(at(i)));
  c.closePath();
}

function herEye(c: Pen, side: 1 | -1, look: Look, { at: A, brow }: Soft, face: Face) {
  const W = A.eyeW, up = A.up, low = A.low, r = A.iris, shade = blend(look.skin, PAINT.ink, 0.55);
  c.save();
  c.translate(side * A.eye[0], A.eye[1]);
  c.scale(side, 1); // +x is now towards the ear
  c.lineCap = c.lineJoin = "round";

  // the brow, drawn along its middle: from x0 by the nose it rises `rise` to a peak, then falls to a tail `A.tail` lower than it began
  const x0 = -0.021, x1 = 0.034, peak = 0.6, b0 = A.brow + (face === "think" ? 0.0025 : 0), rise = 0.0038 * A.arch, body = 0.0042 * brow;
  const along = (x: number) => (x - x0) / (x1 - x0);
  const middle = (x: number) => { const u = along(x); return b0 + (u < peak ? rise * (1 - (1 - u / peak) ** 2) : rise - (rise + A.tail) * ((u - peak) / (1 - peak)) ** 1.7); };
  const half = (x: number) => { const u = along(x); return body * Math.min(1, 0.5 + u / 0.16) * (u < 0.5 ? 1 : 1 - 0.88 * ((u - 0.5) / 0.5) ** 1.3); }; // a round beginning, a full body, a fine tail
  softly(c, rgba(blend(look.hair, look.skin, 0.22), 0.94), 2.5, () => {
    const fade = c.createLinearGradient(x0, 0, x0 + 0.013, 0);
    fade.addColorStop(0, "rgba(0,0,0,0.25)"); fade.addColorStop(1, "#000"); // it begins softly by the nose
    c.fillStyle = fade;
    between(c, x0, x1, (x) => middle(x) + half(x), (x) => middle(x) - half(x)); c.fill();
  });

  c.rotate(A.tilt); // the outer corner sits a little higher, as it is sculpted
  const cu = -0.003, cl = -0.0025; // an almond: both lids turn nearest the nose, so the outer half of the lower lid is the higher: an eye that smiles a little
  const upper = () => { c.moveTo(-W, 0); c.quadraticCurveTo(cu, 2 * up, W, 0); };
  if (face === "blink") {
    softly(c, LASH, 1.5, () => { c.lineWidth = 0.002; c.beginPath(); c.moveTo(-W, 0); c.quadraticCurveTo(cl, -1.4 * low, W, 0); c.stroke(); });
    c.restore();
    return;
  }
  // the eye inside its lids. Both look the same way, so nothing below is mirrored: `side` undoes the flip.
  const cover = 0.24 + 0.06 * A.lid, rest = up + cover * 2 * r - r; // the upper lid rests on the iris; a heavier lid rests lower
  const [ix, iy] = face === "think" ? [side * 0.0048, rest + 0.002] : [0, rest];
  const iris = blend("#4A2A18", look.hair, 0.3);
  c.save();
  c.beginPath(); upper(); c.quadraticCurveTo(cl, -2 * low, -W, 0); c.closePath(); c.clip();
  c.fillStyle = blend(EYE_WHITE, look.skin, 0.3); // a white that belongs to her skin: bright white is what stares
  c.fillRect(-0.04, -0.03, 0.08, 0.06);
  dot(c, ix, iy, r, blend(iris, PAINT.ink, 0.4)); // the dark rim of the iris
  dot(c, ix, iy, r * 0.88, iris);
  c.globalAlpha = 0.6; dot(c, ix, iy - 0.3 * r, 0.6 * r, blend(iris, PAINT.ochre, 0.5)); c.globalAlpha = 1; // light pooled low in the iris: warm, never flat black
  dot(c, ix, iy, 0.4 * r, PAINT.ink);
  dot(c, ix - side * 0.34 * r, iy + 0.36 * r, 0.21 * r, EYE_WHITE); // one highlight, on the lamp's side
  c.globalAlpha = 0.16; c.strokeStyle = PAINT.ink; c.lineWidth = 0.006; c.beginPath(); upper(); c.stroke(); // the lid's shadow on the eye
  c.restore();

  // the lash line: one shape that lies on the lid, fine by the nose and thickest over the outer third, ending level and short
  softly(c, LASH, 1.2, () => {
    c.beginPath(); upper(); c.lineTo(W + 0.003, 0.0014);
    c.quadraticCurveTo(cu + 0.007, 2 * up + 0.006, -W + 0.0015, 0.0006); c.closePath(); c.fill();
  });
  softly(c, rgba(shade, 0.42), 1.5, () => { c.lineWidth = 0.001; c.beginPath(); c.moveTo(W, 0); c.quadraticCurveTo((cl + W) / 2 + 0.004, -low, 0.2 * W, -0.98 * low); c.stroke(); }); // the lower lid, soft and only its outer half
  softly(c, rgba(shade, 0.26 + 0.1 * A.lid), 2, () => {
    c.lineWidth = 0.0013; c.beginPath(); c.moveTo(-0.84 * W, 0.4 * up + 0.0025); c.quadraticCurveTo(cu - 0.001, 2 * up + 0.012 + 0.003 * A.lid, 0.94 * W, 0.0042); c.stroke(); // one soft fold of the lid
  });
  c.restore();
}

function herMouth(c: Pen, look: Look, { at: A, lip, bow }: Soft, face: Face) {
  const M = A.mouthW, lu = A.lipUp, ll = A.lipLow, open = face === "speak" ? 0.0052 : 0;
  const low = blend(look.skin, lip, 0.54), up = blend(low, PAINT.ink, 0.1);
  const full = (x: number) => Math.max(0, 1 - (x / M) ** 2);
  const line = (x: number) => A.lift * (x / M) ** 2; // the line between the lips, as it is sculpted: lowest in the middle, rising to the corners
  const parted = (x: number) => line(x) - open * full(x) ** 0.8; // mid-word the lower lip drops in the middle; the corners stay where they are, turned up
  const top = (x: number) => line(x) + lu * full(x) ** 0.85 * (1 - (bow / lu) * Math.exp(-((x / (0.17 * M)) ** 2))); // two soft peaks and the dip between them
  const under = (x: number) => parted(x) - ll * full(x) ** 1.3; // fullest in the middle third, gone before the corner
  c.save();
  c.translate(0, A.mouth);
  c.lineCap = c.lineJoin = "round";
  if (open) softly(c, blend(PAINT.ink, low, 0.3), 1.5, () => { between(c, -0.86 * M, 0.86 * M, line, parted); c.fill(); });
  softly(c, low, 2.5, () => { between(c, -M, M, parted, under); c.fill(); });
  softly(c, up, 2.5, () => { between(c, -M, M, top, line); c.fill(); });
  if (!open) softly(c, rgba(blend(low, PAINT.ink, 0.55), 0.85), 1.5, () => { c.lineWidth = 0.0009; c.beginPath(); for (let i = -24; i <= 24; i++) c.lineTo((0.95 * M * i) / 24, line((0.95 * M * i) / 24)); c.stroke(); });
  softly(c, rgba(EYE_WHITE, 0.17), 5, () => { c.beginPath(); c.ellipse(-0.08 * M, parted(0) - 0.5 * ll, 0.28 * M, 0.15 * ll, 0, 0, 7); c.fill(); }); // the lower lip catches the light
  c.restore();
  for (const side of [1, -1]) wash(c, side * (M + 0.002), A.mouth + A.lift + 0.0005, 0.005, blend(look.skin, PAINT.ink, 0.6), 0.16); // a soft shadow at each corner, where a dimple would be a smirk
}

function herSkin(c: Pen, look: Look, { at: A, blush }: Soft) {
  const shade = blend(look.skin, PAINT.ink, 0.6);
  for (const side of [1, -1]) {
    wash(c, side * 0.062, 0.177, 0.046, blush, 0.3); // high on the apple of the cheek, wide and faint
    wash(c, side * 0.0078, A.nose - 0.0118, 0.0042, shade, 0.34); // nostrils, only hinted
  }
  if (look.bindi) dot(c, 0, A.bindi, 0.0043, "#6B1F2A"); // between the brows, deep maroon: it has to show on every skin
  for (const side of [1, -1]) wash(c, side * 0.0935, 0.236, 0.013, look.hair, 0.2); // at the temples a shade of her hair lies on the skin in front of the ear: it does not end in a cut line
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
    if (look.soft) {
      c.scale(look.soft.at.size, look.soft.at.size); c.translate(0, -look.soft.at.sink); // her skull sits lower on the neck joint, and larger
      herSkin(c, look, look.soft);
      for (const side of [1, -1] as const) herEye(c, side, look, look.soft, face);
      herMouth(c, look, look.soft, face);
    } else {
      skinPaint(c, look);
      for (const side of [1, -1] as const) eye(c, side, look, face, how);
      mouth(c, look, face, how);
    }
    c.restore();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  made.set(key, texture);
  return texture;
}
