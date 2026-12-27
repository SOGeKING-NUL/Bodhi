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
  /** A woman's face is painted with kajal and a deeper lip. */
  lady?: boolean; bindi?: boolean; stubble?: boolean;
  /** One of the softer women's faces: the head sculpted as `her` in scripts/people/head.mjs, and its own paint. */
  soft?: Soft;
}
/** A softer face. `at` is her measures, the same ones her head was sculpted with. The rest is paint and bearing: her lip colour (mixed half into her skin),
    her blush, how full her brows are (1 is the family's), how deep the dip in her upper lip is, in metres, the colour of her frames if they are not
    the family's, and how she holds her head at rest, as a nod in radians: a little up (below zero), to look at whoever sits across the desk. */
export interface Soft { at: typeof AT.hers.all; lip: string; blush: string; brow: number; bow: number; frames?: string; held: number }

const dark = (c: string, t = 0.3) => blend(c, PAINT.ink, t), pale = (c: string, t = 0.45) => blend(c, PAINT.bone, t);
const TROUSERS = blend(PAINT.gadget, PAINT.grey, 0.22), DENIM = blend(PAINT.sky, PAINT.ink, 0.58), LEGGINGS = blend(PAINT.bone, PAINT.grey, 0.25);

export const CAST: Record<PegId, Look> = {
  priya: { cloth: PAINT.rose, trim: PAINT.roseLight, second: dark(PAINT.rose, 0.24), skin: SKIN.honey, hair: HAIR.black, prop: PAINT.teal, weave: "zari", lady: true, bindi: true },
  rajesh: { cloth: PAINT.teal, trim: pale(PAINT.teal, 0.6), second: TROUSERS, skin: SKIN.almond, hair: HAIR.black, prop: PAINT.ink, weave: "check" },
  arjun: { cloth: PAINT.violet, trim: pale(PAINT.violet), second: DENIM, skin: SKIN.wheat, hair: HAIR.brown, prop: PAINT.gadget, weave: "plain", stubble: true },
  meenakshi: { cloth: PAINT.leaf, trim: pale(PAINT.leaf, 0.55), second: dark(PAINT.leaf, 0.34), skin: SKIN.chestnut, hair: HAIR.black, prop: HAIR.black, weave: "handloom", lady: true, bindi: true },
  moderator: { cloth: PAINT.bone, trim: pale(PAINT.bone, 0.5), second: PAINT.gadget, skin: SKIN.almond, hair: HAIR.grey, prop: blend(PAINT.wood, PAINT.ink, 0.45), weave: "khadi" },
  aarav: { cloth: PAINT.sky, trim: pale(PAINT.sky), second: TROUSERS, skin: SKIN.honey, hair: HAIR.black, prop: PAINT.ink, weave: "plain" },
  kabir: { cloth: PAINT.ochre, trim: pale(PAINT.ochre), second: LEGGINGS, skin: SKIN.chestnut, hair: HAIR.black, prop: blend(PAINT.wood, PAINT.ink, 0.45), weave: "khadi" },
  dev: { cloth: PAINT.plum, trim: pale(PAINT.plum, 0.55), second: DENIM, skin: SKIN.umber, hair: HAIR.black, prop: PAINT.ink, weave: "check" },
  meera: { cloth: PAINT.rose, trim: PAINT.roseLight, second: LEGGINGS, skin: SKIN.wheat, hair: HAIR.brown, prop: PAINT.ochre, weave: "plain", lady: true },
  ananya: { cloth: PAINT.teal, trim: pale(PAINT.teal), second: dark(PAINT.teal, 0.5), skin: SKIN.almond, hair: HAIR.black, prop: PAINT.ochre, weave: "khadi", lady: true, bindi: true },
  sana: { cloth: PAINT.leaf, trim: pale(PAINT.leaf), second: LEGGINGS, skin: SKIN.honey, hair: HAIR.brown, prop: PAINT.plum, weave: "plain", lady: true },
};
export type Who = PegId;

const hers = (who: "priya" | "meenakshi") => ({ ...AT.hers.all, ...AT.hers[who] });
/** Hair with the first grey in it. */
const GREYING = blend(HAIR.black, HAIR.grey, 0.2);
/** The softer faces, for the women who have one so far. Nobody's skin changes: the lip and the blush are mixed for each skin, deeper on a deeper one.
    To make them the default, move each `soft` (and Meenakshi's hair and braid) into CAST and bake her soft head and bodies as hers (see `alt.soft` in scripts/people/cast.mjs). */
export const SOFT: Partial<Record<PegId, Look>> = {
  priya: { ...CAST.priya, soft: { at: hers("priya"), lip: "#A8404E", blush: "#C8664F", brow: 1, bow: 0.0028, held: -0.07 } },
  meenakshi: { ...CAST.meenakshi, hair: GREYING, prop: GREYING, soft: { at: hers("meenakshi"), lip: "#8C3A44", blush: "#9A4038", brow: 1.12, bow: 0.0014, frames: "#B08A52", held: -0.07 } },
};
