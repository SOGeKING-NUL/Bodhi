"use client";

import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

const NARROW = "(max-width: 760px)";
const watch = (changed: () => void) => { const m = matchMedia(NARROW); m.addEventListener("change", changed); return () => m.removeEventListener("change", changed); };
/** True on a phone-sized screen: the scene is cropped close and the coding round has no editor. */
export const useNarrow = () => useSyncExternalStore(watch, () => matchMedia(NARROW).matches, () => false);

export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Make a change of layout as a view transition, so things travel to their new place instead of jumping there. */
export function morph(change: () => void) {
  if (!("startViewTransition" in document) || reducedMotion()) return change();
  // A phone that hides its address bar in the middle of one cuts it short. The change itself has happened by then.
  document.startViewTransition(() => flushSync(change)).ready.catch(() => {});
}
