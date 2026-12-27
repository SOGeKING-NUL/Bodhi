import { CanvasTexture, SRGBColorSpace } from "three";
import { PAINT } from "../_ui/paint";
import AT from "./landmarks.json";
import { blend, EYE_WHITE, type Look, type Measures, type Soft } from "./tones";

/* The paint on a face. The form is clay (see scripts/people/head.mjs): lids, brow ridge, nose, lips. What is painted is
   only what a figurine painter would add with a fine brush: the eye inside its lids, the lash line, brows, lip colour.
   It is drawn once on a canvas, in the head's own metres, on a ground of the skin's paint, and the shader lays it over
   the front of the head. Four faces share one sheet so a look can change in a frame. */

export type Face = "calm" | "speak" | "think" | "blink";
/** x, y, width, height of the picture on the head, measured from the neck joint. */
export const FACE_RECT = AT.rect as [number, number, number, number];
/** Where each face is on the sheet: column, and row counted from the bottom. */
export const FACE_CELL: Record<Face, readonly [number, number]> = { calm: [0, 1], speak: [1, 1], think: [0, 0], blink: [1, 0] };

const CELL = 512;
/** Half the width of an eye. The lids' edges are the two curves the sculpt uses: 0.0088 - 12.5x² above and 9.7x² - 0.0068 below. */
const W = 0.0265;
type Pen = CanvasRenderingContext2D;
const LASH = "#231815", BROWN = "#9A5446", TEETH = "#F2E4CE";
/** How large his eye is beside the family's. The same number shapes the lids in scripts/people/cast.mjs. */
const HIS = 0.95;

const upper = (c: Pen) => { c.moveTo(-W, 0); c.quadraticCurveTo(0, 0.0176, W, 0); };
const almond = (c: Pen) => { c.beginPath(); upper(c); c.quadraticCurveTo(0, -0.0136, -W, 0); c.closePath(); };
const dot = (c: Pen, x: number, y: number, r: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };

function eye(c: Pen, side: 1 | -1, look: Look, face: Face) {
  const shade = blend(look.skin, PAINT.ink, 0.55);
  c.save();
  c.translate(side * AT.eye[0], AT.eye[1]);
  c.scale(side, 1); // +x is now towards the ear
  c.lineCap = c.lineJoin = "round";

  // brows: heavy, low and nearly straight, thick by the nose and fine at the tail
  c.save();
  c.translate(0, (face === "think" ? 0.003 : 0) - 0.0018);
  c.translate(0, 0.034); c.rotate(-0.06); c.scale(1, 1.28); c.translate(0, -0.034);
  softly(c, rgba(blend(look.hair, look.skin, 0.14), 0.96), 2, () => {
    c.beginPath(); c.moveTo(-0.0275, 0.0262); c.quadraticCurveTo(-0.0305, 0.03, -0.0265, 0.0338);
    c.quadraticCurveTo(-0.006, 0.0408, 0.014, 0.0392); c.quadraticCurveTo(0.027, 0.037, 0.0365, 0.0296);
    c.quadraticCurveTo(0.025, 0.0338, 0.012, 0.0338); c.quadraticCurveTo(-0.008, 0.0322, -0.0275, 0.0262); c.fill();
  });
  c.restore();

  c.rotate(0.07); // the outer corner sits a little higher
  c.scale(HIS, HIS); // as the lids are sculpted: see `eye` in scripts/people/cast.mjs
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
  c.fillStyle = blend(EYE_WHITE, look.skin, 0.16);
  c.fillRect(-0.03, -0.02, 0.06, 0.04);
  dot(c, ix, iy, 0.0096, iris);
  c.globalAlpha = 0.55; dot(c, ix, iy - 0.0027, 0.0062, blend(iris, PAINT.ochre, 0.42)); c.globalAlpha = 1; // light pooled low in the iris
  dot(c, ix, iy, 0.0041, PAINT.ink);
  dot(c, ix - side * 0.0031, iy + 0.0034, 0.0019, EYE_WHITE); // one highlight, on the lamp's side
  c.globalAlpha = 0.24; c.strokeStyle = PAINT.ink; c.lineWidth = 0.0052; c.beginPath(); upper(c); c.stroke(); // the lid's shadow on the eye
  c.restore();

  softly(c, LASH, 1, () => { c.lineWidth = 0.0019; c.beginPath(); upper(c); c.stroke(); });
  c.globalAlpha = 0.3; c.strokeStyle = shade; c.lineWidth = 0.0011;
  c.beginPath(); c.moveTo(W, 0); c.quadraticCurveTo(0.0185, -0.0062, 0.0075, -0.0064); c.stroke(); // the lower lid, only its outer third
  c.globalAlpha = 0.26; c.lineWidth = 0.0013; c.beginPath(); c.moveTo(-0.023, 0.007); c.quadraticCurveTo(0.002, 0.0238, 0.028, 0.006); c.stroke(); // the fold of the lid
  c.restore();
}

function mouth(c: Pen, look: Look, face: Face) {
  const low = blend(look.skin, BROWN, 0.42), up = blend(low, PAINT.ink, 0.16), open = face === "speak" ? 0.0062 : 0;
  c.save();
  c.translate(0, AT.mouth);
  c.lineCap = c.lineJoin = "round";
  c.scale(1.16, 0.86);
  if (open) { c.fillStyle = blend(PAINT.ink, low, 0.22); c.beginPath(); c.ellipse(0, -0.0018, 0.0175, 0.0062, 0, 0, 7); c.fill(); } // mid-word
  softly(c, low, 2.5, () => {
    c.beginPath(); c.moveTo(-0.0275, 0.0038 - open * 0.3); c.quadraticCurveTo(0, -0.0038 - open * 1.5, 0.0275, 0.0038 - open * 0.3);
    c.quadraticCurveTo(0.0225, -0.0165 - open, 0, -0.0172 - open); c.quadraticCurveTo(-0.0225, -0.0165 - open, -0.0275, 0.0038 - open * 0.3); c.fill();
  });
  softly(c, up, 2.5, () => {
    c.beginPath(); c.moveTo(-0.0275, 0.0038); c.quadraticCurveTo(-0.018, 0.0108, -0.009, 0.0132); c.quadraticCurveTo(-0.004, 0.0128, 0, 0.0106);
    c.quadraticCurveTo(0.004, 0.0128, 0.009, 0.0132); c.quadraticCurveTo(0.018, 0.0108, 0.0275, 0.0038); c.quadraticCurveTo(0, -0.0038, -0.0275, 0.0038); c.fill();
  });
  if (!open) softly(c, blend(low, PAINT.ink, 0.62), 1.5, () => { c.lineWidth = 0.0014; c.beginPath(); c.moveTo(-0.0285, 0.0042); c.quadraticCurveTo(0, -0.0042, 0.0285, 0.0042); c.stroke(); });
  c.globalAlpha = 0.16; c.fillStyle = EYE_WHITE; c.beginPath(); c.ellipse(-0.003, -0.0082 - open, 0.009, 0.0028, 0, 0, 7); c.fill(); // the lower lip catches the light
  c.restore();
}

/** A soft patch of paint: full in the middle, nothing at r. */
function wash(c: Pen, x: number, y: number, r: number, colour: string, alpha: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, r), a = Math.round(alpha * 255).toString(16).padStart(2, "0");
  g.addColorStop(0, colour + a); g.addColorStop(1, colour + "00");
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}

function skin(c: Pen, look: Look) {
  const warm = blend(look.skin, "#C8554F", 0.55), shade = blend(look.skin, PAINT.ink, 0.6);
  for (const side of [1, -1]) {
    wash(c, side * 0.074, 0.162, 0.044, warm, 0.12);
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
}

/* ---------- her face ----------
   The paint for a woman's head, sculpted as `her` in scripts/people/head.mjs. Her measures come from landmarks.json (`hers`), the same numbers her
   lids and lips were sculpted with. Nothing has a hard edge: brows, lips and lashes are laid down soft, as a loaded brush leaves them. The eye is
   large and its iris fills it from lid to lid, so no white shows under it (that is a stare); both lids are the curves the clay was cut with, the
   lower one lowest under the outer edge of the iris, which is an eye that smiles; the lid has a fold and a shade under it, the lash line is full and
   the lower lid has its kajal; the brow begins fine and light over the inner corner and its tail comes well down, because from across a desk a tail
   rides up; the mouth is a smile, flat in the middle and turned up into corners that are tucked in by a soft shadow, over a lower lip that is a
   shallow bowl and not a V; mid-word her upper teeth show, so that an open mouth is talk and not a telling-off; and where her hair begins a shade of
   it lies on the skin. */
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

const ease = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The two edges of her lids, as heights above the eye's middle: the same as herLids3 in scripts/people/head.mjs. */
function lidsOf(A: Measures) {
  const at = (x: number, k: number) => Math.abs((x - k * (1 - (x / A.eyeW) ** 2)) / A.eyeW) ** A.round;
  return [(x: number) => A.up * (1 - at(x, A.peak)), (x: number) => -A.low * (1 - at(x, A.dip))] as const;
}
/** A line along a height at x, from x0 to x1. */
function trace(c: Pen, x0: number, x1: number, y: (x: number) => number) {
  c.beginPath();
  for (let i = 0; i <= 32; i++) { const x = x0 + ((x1 - x0) * i) / 32; c.lineTo(x, y(x)); }
}

function herEye(c: Pen, side: 1 | -1, look: Look, { at: A, more: P, brow }: Soft, face: Face) {
  const W = A.eyeW, r = A.iris, [upper, lower] = lidsOf(A), shade = blend(look.skin, PAINT.ink, 0.55);
  c.save();
  c.translate(side * A.eye[0], A.eye[1]);
  c.scale(side, 1); // +x is now towards the ear
  c.lineCap = c.lineJoin = "round";

  // the brow, along its middle: it begins fine and light over the inner corner of the eye, rises to a peak past the iris and comes down to a fine tail well below where it began
  const x0 = A.browIn, x1 = A.browOut, peak = A.browPeak, b0 = A.brow + (face === "think" ? 0.0025 : 0), rise = 0.0038 * A.arch, body = 0.0042 * brow;
  const along = (x: number) => (x - x0) / (x1 - x0);
  // (its inner end is `inner` above where it began: with her head a little down, inner ends that are the lowest part of the brows are a frown)
  const inner = Math.min(0.0021, 0.6 * rise);
  const middle = (x: number) => { const u = along(x); return b0 + (u < peak ? inner + (rise - inner) * (1 - (1 - u / peak) ** 2) : rise - (rise + A.tail) * ((u - peak) / (1 - peak)) ** 1.6); };
  const half = (x: number) => { const u = along(x); return body * (0.3 + 0.7 * ease(0, 0.42, u)) * (u < 0.55 ? 1 : 1 - 0.9 * ((u - 0.55) / 0.45) ** 1.2); };
  softly(c, rgba(blend(look.hair, look.skin, P.browSkin), 0.92), 3.5, () => {
    const fade = c.createLinearGradient(x0, 0, x0 + 0.027, 0);
    fade.addColorStop(0, "rgba(0,0,0,0)"); fade.addColorStop(1, "#000");
    c.fillStyle = fade;
    between(c, x0, x1, (x) => middle(x) + half(x), (x) => middle(x) - half(x)); c.fill();
  });

  c.rotate(A.tilt); // the outer corner sits a little higher, as it is sculpted
  if (face === "blink") {
    softly(c, LASH, 1.5, () => { c.lineWidth = 0.6 * P.lash + 0.0008; trace(c, -W, W, (x) => 0.75 * lower(x)); c.stroke(); });
    c.restore();
    return;
  }
  // the eye inside its lids. Both look the same way, so nothing below is mirrored: `side` undoes the flip.
  const rest = A.up + A.cover * 2 * r - r; // the upper lid rests on the iris, and the lower lid touches it
  const [ix, iy] = face === "think" ? [side * 0.0048, rest + 0.002] : [0, rest];
  c.save();
  between(c, -W, W, upper, lower); c.clip();
  c.fillStyle = blend(EYE_WHITE, look.skin, 0.38); // a white that belongs to her skin, in shade towards both corners: a bright white stares
  c.fillRect(-0.05, -0.04, 0.1, 0.08);
  for (const end of [-1, 1]) wash(c, end * W, 0, 0.62 * W, blend(look.skin, PAINT.ink, 0.3), 0.6);
  dot(c, ix, iy, r, blend(P.iris, PAINT.ink, 0.5)); // the dark rim of the iris
  dot(c, ix, iy, 0.9 * r, P.iris);
  c.globalAlpha = 0.6; dot(c, ix, iy - 0.3 * r, 0.6 * r, blend(P.iris, PAINT.ochre, 0.5)); c.globalAlpha = 1; // light pooled low in the iris
  dot(c, ix, iy, 0.42 * r, PAINT.ink);
  dot(c, ix - side * 0.36 * r, iy + 0.38 * r, 0.23 * r, EYE_WHITE); // one highlight, on the lamp's side
  c.globalAlpha = 0.2; c.strokeStyle = PAINT.ink; c.lineWidth = 0.007; trace(c, -W, W, upper); c.stroke(); // the lid's shadow on the eye
  c.restore();

  // the lid: a fold above the lashes and a soft shade between the two
  const fold = (x: number) => upper(x) + P.fold * (0.55 + 0.45 * (1 - (x / W) ** 2));
  softly(c, rgba(blend(look.skin, "#6E3A2E", 0.5), P.shadow), 4, () => { between(c, -0.9 * W, W, fold, upper); c.fill(); });
  softly(c, rgba(shade, P.crease), 2, () => { c.lineWidth = 0.0012; trace(c, -0.82 * W, 0.96 * W, fold); c.stroke(); });
  // the lash line: one shape on the lid's edge, fine by the nose, fullest over the outer third, finer again at the corner and ending just past it, almost level
  const edge = (x: number) => (x <= W ? upper(x) : 0.12 * (x - W)), thick = (x: number) => P.lash * (0.3 + 0.7 * ease(-0.5 * W, 0.6 * W, x)) * (x <= W ? 1 - 0.5 * ease(0.8 * W, W, x) : 0.5 * (1 - (x - W) / P.flick));
  softly(c, LASH, 1.2, () => { between(c, -W, W + P.flick, (x) => edge(x) + thick(x), edge); c.fill(); });
  softly(c, rgba(LASH, P.kajal), 3, () => { c.lineWidth = 0.0011; trace(c, -0.15 * W, W, lower); c.stroke(); }); // kajal along the lower lid, soft, and only its outer half
  c.restore();
}

function herMouth(c: Pen, look: Look, { at: A, more: P, lip, bow }: Soft, face: Face) {
  const M = A.mouthW, lu = A.lipUp, ll = A.lipLow, open = face === "speak" ? 0.0056 : A.part;
  const low = blend(look.skin, lip, P.lipMix), up = blend(low, PAINT.ink, 0.12);
  const u = (x: number) => Math.min(1, Math.abs(x / M));
  const line = (x: number) => A.lift * u(x) ** A.smile; // the line between the lips, as it is sculpted: flat in the middle, turning up to the corners
  const parted = (x: number) => line(x) - open * (1 - u(x) ** 2) ** 0.8;
  // the upper edge is itself a curve: two soft peaks with the dip between them, a fall from each peak, and then the rise into the corner, which is
  // the highest point of the mouth. Both lips end round, a little short of the corner: an end that is a needle is a smile that is stuck on
  const round = (x: number) => 1 - u(x) ** 9;
  const top = (x: number) => line(x) + lu * (1 - u(x) ** 1.25) * round(x) * (1 - (bow / lu) * Math.exp(-((x / (0.17 * M)) ** 2)));
  const under = (x: number) => parted(x) - ll * (1 - u(x) ** 2.2) ** 0.7; // a shallow bowl: still most of its depth two thirds of the way out
  c.save();
  c.translate(0, A.mouth);
  c.lineCap = c.lineJoin = "round";
  if (open) softly(c, blend(low, PAINT.ink, 0.5), 2.5, () => { between(c, -0.88 * M, 0.88 * M, line, parted); c.fill(); }); // warm and soft inside: a black hole with an outline is not talk
  if (open > 0.004) softly(c, TEETH, 2, () => { between(c, -0.66 * M, 0.66 * M, line, (x) => line(x) - 0.56 * open * (1 - (x / (0.66 * M)) ** 2)); c.fill(); }); // her upper teeth: she is smiling while she talks
  softly(c, low, 2.5, () => { between(c, -M, M, parted, under); c.fill(); });
  softly(c, up, 2.5, () => { between(c, -M, M, top, line); c.fill(); });
  if (!open) {
    // the line between the lips: lightest in the middle and darkest towards the corners
    const between2 = blend(low, PAINT.ink, 0.55);
    softly(c, rgba(between2, 0.5), 2, () => { c.lineWidth = 0.0009; trace(c, -0.96 * M, 0.96 * M, line); c.stroke(); });
    for (const side of [1, -1]) softly(c, rgba(between2, 0.6), 2.5, () => { c.lineWidth = 0.001; trace(c, side * 0.5 * M, side * 0.97 * M, line); c.stroke(); });
  }
  softly(c, rgba(EYE_WHITE, 0.2), 5, () => { c.beginPath(); c.ellipse(-0.08 * M, parted(0) - 0.48 * ll, 0.3 * M, 0.16 * ll, 0, 0, 7); c.fill(); }); // the lower lip catches the light
  c.restore();
  for (const side of [1, -1]) wash(c, side * (M + 0.001), A.mouth + A.lift + 0.0008, 0.0072, blend(look.skin, PAINT.ink, 0.5), P.tuck); // each corner is tucked into the cheek by a small soft shadow
}

function herSkin(c: Pen, look: Look, { at: A, more: P, blush }: Soft) {
  const shade = blend(look.skin, PAINT.ink, 0.6), h = AT.hers.hair[A.hair as "priya"];
  for (const side of [1, -1]) {
    wash(c, side * (A.apple[0] + 0.0015), A.apple[1] + 0.003, 0.043, blush, P.glow); // on the apple of the cheek, under the outer half of the eye, wide and faint: out by the ear it is rouge
    wash(c, side * 0.36 * A.noseW, A.nose - 0.0118, 0.0042, shade, 0.34); // nostrils, only hinted
  }
  // a soft shade down each side of the bridge of the nose, which slims it, as a painter would
  softly(c, rgba(shade, 0.13), 6, () => { c.lineWidth = 0.004; for (const side of [1, -1]) { c.beginPath(); c.moveTo(side * 0.0115, A.eye[1] + 0.004); c.lineTo(side * 0.0125, A.nose + 0.014); c.stroke(); } });
  wash(c, 0, A.nose - 0.0125, 0.0125, shade, 0.2); // a soft shadow under the tip of the nose: it is a nose, not a peg
  // the years, kindly: one soft line each side from the wing of the nose round the cheek to the corner of the mouth, as a smile leaves it
  if (P.lines) softly(c, rgba(shade, P.lines), 5, () => {
    c.lineWidth = 0.0016;
    for (const side of [1, -1]) { c.beginPath(); c.moveTo(side * (A.noseW + 0.0035), A.nose - 0.003); c.quadraticCurveTo(side * (A.mouthW + 0.0075), A.nose - 0.02, side * (A.mouthW + 0.007), A.mouth + A.lift + 0.007); c.stroke(); }
  });
  if (look.bindi) dot(c, 0, A.bindi, 0.0043, "#6B1F2A");
  // where her hair begins, a shade of it lies on the skin, so that it does not end in a cut line: along the arch of each side of the parting
  // (the same arch the hair was cut to, see herHair3) and down in front of the ear
  softly(c, rgba(look.hair, 0.45), 7, () => {
    c.lineWidth = 0.006;
    for (const i of [0, 1]) {
      const a = h.a[i], b = h.b[i], k = 2 / h.p[i];
      c.beginPath();
      for (let n = 0; n <= 24; n++) { const t = (n / 24) * 1.5708; c.lineTo(h.part + (i ? 1 : -1) * a * Math.cos(t) ** k, h.line - b + b * Math.sin(t) ** k + 0.002); }
      c.stroke();
    }
  });
}

const made = new Map<string, CanvasTexture>();
/** One sheet per look, shared by every figurine of that person on the page and kept for its life. */
export function faceTexture(look: Look) {
  const key = JSON.stringify(look);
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
      skin(c, look);
      for (const side of [1, -1] as const) eye(c, side, look, face);
      mouth(c, look, face);
    }
    c.restore();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  made.set(key, texture);
  return texture;
}
