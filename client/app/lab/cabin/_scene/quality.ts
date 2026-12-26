/* What the scene may spend. Four effects can be switched in the address, for measuring: `?fx=noise,ao` leaves only those two on
   and `?fx=` turns all four off. The tier can be fixed there too: `?tier=low`. Left alone, the tier is guessed from the device,
   and Stage.tsx steps down from it (see `ladder`) if the frames run slow. */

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
/** What a device that runs slow is given in place of its tier, a step at a time: fewer pixels, and a smaller shadow map if it has one.
    The shadow map is never switched off or on while the page runs: that rebuilds every lit shader, and the frame that does it takes a second. */
export function ladder(tier: Tier, phone: boolean) {
  const top = { ...TIERS[tier], dpr: phone && tier === "low" ? 1.5 : TIERS[tier].dpr }, small = Math.min(top.shadow, 512);
  const steps = [top, ...(tier === "high" ? [TIERS.mid] : []), { dpr: 1.25, shadow: small, soft: 1.5 }, { dpr: 1, shadow: small, soft: 1.5 }];
  return steps.filter((s, i) => i === 0 || s.dpr < top.dpr);
}
