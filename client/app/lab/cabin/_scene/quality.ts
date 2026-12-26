/* What the scene may spend. Four effects can be switched in the address, for measuring: `?fx=noise,ao` leaves only those two on
   and `?fx=` turns all four off. The tier can be fixed there too: `?tier=low`. Left alone, the tier is guessed from the device,
   and Stage.tsx steps it down if the frames run slow. */

/** noise: surfaces are patterned, not flat. rough: polished things catch the light of the window. ao: corners are shaded. shadow: the key light casts one. */
export type Fx = "noise" | "rough" | "ao" | "shadow";
export type Tier = "high" | "mid" | "low";
/** `dpr` is the most device pixels drawn for one CSS pixel, `shadow` the size of the shadow map (none: the soft shadows painted on the floor do the work), `soft` how far its edge is blurred. */
export const TIERS: Record<Tier, { dpr: number; shadow: number; soft: number }> = {
  high: { dpr: 1.75, shadow: 2048, soft: 3.5 }, // an ordinary laptop
  mid: { dpr: 1.5, shadow: 1024, soft: 2.5 }, // a weak laptop
  low: { dpr: 1.25, shadow: 0, soft: 0 }, // a phone: baked light only
};
const ALL: Fx[] = ["noise", "rough", "ao", "shadow"];

/** The effects the address leaves on. */
export function effects(): Record<Fx, boolean> {
  const list = typeof location === "undefined" ? null : new URLSearchParams(location.search).get("fx");
  return Object.fromEntries(ALL.map((f) => [f, list === null || list.split(",").includes(f)])) as Record<Fx, boolean>;
}
/** The tier to start on, and whether the address fixed it (then it is never stepped down). */
export function startTier(phone: boolean): { tier: Tier; fixed: boolean } {
  const asked = new URLSearchParams(location.search).get("tier");
  if (asked === "high" || asked === "mid" || asked === "low") return { tier: asked, fixed: true };
  return { tier: phone ? "low" : (navigator.hardwareConcurrency ?? 4) >= 8 ? "high" : "mid", fixed: false };
}
export const below = (tier: Tier): Tier | null => (tier === "high" ? "mid" : tier === "mid" ? "low" : null);
