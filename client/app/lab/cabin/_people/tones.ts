import { PAINT, setOf } from "../_ui/paint";
import type { PegId } from "../_ui/people";
import AT from "./landmarks.json";

/* What the figurines are painted with, beyond the seven cloths in PAINT: skin, hair and the few paints a face needs.
   Five skins across the cast, from wheat to deep brown. */
export const SKIN = { wheat: "#E3BE99", honey: "#D6A277", almond: "#C28D62", chestnut: "#A8754E", umber: "#885D40" } as const;
export const HAIR = { black: "#2A211F", brown: "#4B352B", grey: PAINT.grey } as const;
/** The white of an eye. Everything else on a face is mixed from PAINT, the skin and the hair. */
export const EYE_WHITE = "#F6EFE4";
/** Zari is the palette's marigold, the same in both variants: people keep their clothes. */
export const ZARI = setOf("light").lamp;

/** Two paints mixed, t of the second, as a hex. */
export function blend(a: string, b: string, t: number) {
  const ch = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return "#" + [0, 1, 2].map((i) => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * t).toString(16).padStart(2, "0")).join("");
}

/** How the first cloth is painted: a saree with zari and butis, a handloom saree with a plain border, checks, a plain weave, khadi. */
export type Weave = "zari" | "handloom" | "check" | "plain" | "khadi";
export interface Look {
  /** The four paints of a body, in the order its mesh was baked with: the main cloth, the second cloth, skin, whatever is held or worn. */
  cloth: string; second: string; skin: string; prop: string;
  /** The lighter thread of the cloth: a border, the pale squares of a check. */
  trim: string;
  hair: string; weave: Weave;
  bindi?: boolean; stubble?: boolean;
  /** A woman's face: her head is sculpted as `her` in scripts/people/head.mjs, and has its own paint. */
  soft?: Soft;
}
/** A woman's face. `at` is her measures, the same ones her head was sculpted with. The rest is paint and bearing: her lip colour (mixed half into her skin),
    her blush, how full her brows are (1 is the family's), how deep the dip in her upper lip is, in metres, the colour of her frames if they are not
    the family's, and how she holds her head at rest, as a nod in radians: a little up (below zero), to look at whoever sits across the desk. */
export interface Soft { at: Measures; lip: string; blush: string; brow: number; bow: number; frames?: string; held: number; more: More }
/** Her measures (see `note3` in landmarks.json): the family's, then her own over them. */
export type Measures = Omit<typeof AT.hers.all, keyof typeof AT.hers.r3> & typeof AT.hers.r3 & { hair: string };
/** What her paint needs besides: the colour of the iris; the lash line at its thickest and how far it runs past the outer corner, in metres;
    how strong the line along the lower lid is; how far above the lashes the fold of the lid lies, how strong it is, and how deep the shade between them;
    how much skin is mixed into the brow; how far the lips are from her skin towards `lip`; the shadow that tucks in each corner of the mouth; and how strong the
    blush is. Strengths are 0 to 1. */
export interface More { iris: string; lash: number; flick: number; kajal: number; fold: number; crease: number; shadow: number; browSkin: number; lipMix: number; tuck: number; glow: number;
  /** How much grey is in her hair at the temples, as a few fine streaks (0 to 1), and how strong the soft lines of a smile are from her nose to the corners of her mouth. */
  grey?: number; lines?: number }

const dark = (c: string, t = 0.3) => blend(c, PAINT.ink, t), pale = (c: string, t = 0.45) => blend(c, PAINT.bone, t);
const TROUSERS = blend(PAINT.gadget, PAINT.grey, 0.22), DENIM = blend(PAINT.sky, PAINT.ink, 0.58), LEGGINGS = blend(PAINT.bone, PAINT.grey, 0.25);

const hers = (who: "priya" | "meenakshi" | "meera" | "ananya" | "sana"): Measures => ({ ...AT.hers.all, ...AT.hers.r3, ...AT.hers[who] });
/** The women's faces. The lip and the blush are mixed for each skin, deeper on a deeper one. */
const HERS: Record<Parameters<typeof hers>[0], Soft> = {
  // 32 to 38. Her blush is her own skin, warmer, and faint
  priya: { at: hers("priya"), lip: "#B8475A", blush: blend(SKIN.honey, "#C4563E", 0.62), brow: 1.08, bow: 0.0022, held: -0.07,
    more: { iris: "#4C2A16", lash: 0.0036, flick: 0.0012, kajal: 0.3, fold: 0.006, crease: 0.3, shadow: 0.28, browSkin: 0.3, lipMix: 0.45, tuck: 0.3, glow: 0.3 } },
  // about forty-five: near-black hair with a few grey strands at the temples, thin frames in a light horn, the soft lines of a smile
  meenakshi: { at: hers("meenakshi"), lip: "#9A3E48", blush: blend(SKIN.chestnut, "#AE4A38", 0.6), brow: 1.1, bow: 0.0016, frames: "#C4A678", held: -0.07,
    more: { iris: "#3E2212", lash: 0.0032, flick: 0.001, kajal: 0.28, fold: 0.0062, crease: 0.36, shadow: 0.3, browSkin: 0.3, lipMix: 0.42, tuck: 0.3, glow: 0.26, grey: 1, lines: 0.2 } },
  // the students hold their heads level: they are seen across a room
  meera: { at: hers("meera"), lip: "#C4566A", blush: blend(SKIN.wheat, "#D8664E", 0.6), brow: 1.05, bow: 0.002, held: -0.03,
    more: { iris: "#5A341C", lash: 0.0036, flick: 0.001, kajal: 0.3, fold: 0.006, crease: 0.3, shadow: 0.24, browSkin: 0.3, lipMix: 0.46, tuck: 0.3, glow: 0.32 } },
  ananya: { at: hers("ananya"), lip: "#A04052", blush: blend(SKIN.almond, "#B8503C", 0.6), brow: 1.1, bow: 0.0026, held: -0.03,
    more: { iris: "#3E2212", lash: 0.0036, flick: 0.0016, kajal: 0.38, fold: 0.0056, crease: 0.34, shadow: 0.3, browSkin: 0.24, lipMix: 0.45, tuck: 0.28, glow: 0.26 } },
  sana: { at: hers("sana"), lip: "#B84C60", blush: blend(SKIN.honey, "#C4563E", 0.62), brow: 0.95, bow: 0.0024, held: -0.03,
    more: { iris: "#4A2A18", lash: 0.0034, flick: 0.0012, kajal: 0.32, fold: 0.006, crease: 0.32, shadow: 0.28, browSkin: 0.3, lipMix: 0.45, tuck: 0.3, glow: 0.3 } },
};

export const CAST: Record<PegId, Look> = {
  priya: { cloth: PAINT.rose, trim: PAINT.roseLight, second: dark(PAINT.rose, 0.24), skin: SKIN.honey, hair: HAIR.black, prop: PAINT.teal, weave: "zari", bindi: true, soft: HERS.priya },
  rajesh: { cloth: PAINT.teal, trim: pale(PAINT.teal, 0.6), second: TROUSERS, skin: SKIN.almond, hair: HAIR.black, prop: PAINT.ink, weave: "check" },
  arjun: { cloth: PAINT.violet, trim: pale(PAINT.violet), second: DENIM, skin: SKIN.wheat, hair: HAIR.brown, prop: PAINT.gadget, weave: "plain", stubble: true },
  meenakshi: { cloth: PAINT.leaf, trim: pale(PAINT.leaf, 0.55), second: dark(PAINT.leaf, 0.34), skin: SKIN.chestnut, hair: HAIR.black, prop: HAIR.black, weave: "handloom", bindi: true, soft: HERS.meenakshi },
  moderator: { cloth: PAINT.bone, trim: pale(PAINT.bone, 0.5), second: PAINT.gadget, skin: SKIN.almond, hair: HAIR.grey, prop: blend(PAINT.wood, PAINT.ink, 0.45), weave: "khadi" },
  aarav: { cloth: PAINT.sky, trim: pale(PAINT.sky), second: TROUSERS, skin: SKIN.honey, hair: HAIR.black, prop: PAINT.ink, weave: "plain" },
  kabir: { cloth: PAINT.ochre, trim: pale(PAINT.ochre), second: LEGGINGS, skin: SKIN.chestnut, hair: HAIR.black, prop: blend(PAINT.wood, PAINT.ink, 0.45), weave: "khadi" },
  dev: { cloth: PAINT.plum, trim: pale(PAINT.plum, 0.55), second: DENIM, skin: SKIN.umber, hair: HAIR.black, prop: PAINT.ink, weave: "check" },
  meera: { cloth: PAINT.rose, trim: PAINT.roseLight, second: LEGGINGS, skin: SKIN.wheat, hair: HAIR.brown, prop: PAINT.ochre, weave: "plain", soft: HERS.meera },
  ananya: { cloth: PAINT.teal, trim: pale(PAINT.teal), second: dark(PAINT.teal, 0.5), skin: SKIN.almond, hair: HAIR.black, prop: PAINT.ochre, weave: "khadi", bindi: true, soft: HERS.ananya },
  sana: { cloth: PAINT.leaf, trim: pale(PAINT.leaf), second: LEGGINGS, skin: SKIN.honey, hair: HAIR.brown, prop: PAINT.plum, weave: "plain", soft: HERS.sana },
};
export type Who = PegId;
