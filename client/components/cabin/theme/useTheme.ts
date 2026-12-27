"use client";

import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

/** Three times of day. "dusk" is the day with the sun gone: a dimmer page, still dark text on a light ground. */
export type Theme = "light" | "dusk" | "dark";
export const TIMES: { id: Theme; label: string }[] = [{ id: "light", label: "Day" }, { id: "dusk", label: "Dusk" }, { id: "dark", label: "Night" }];
export const THEME_KEY = "bodhi-theme";
const EVENT = "bodhi-theme";

const root = () => document.querySelector<HTMLElement>("[data-site]");
const read = (): Theme => { const t = root()?.dataset.theme; return t === "dark" || t === "dusk" ? t : "light"; };
const subscribe = (changed: () => void) => {
  addEventListener(EVENT, changed);
  return () => removeEventListener(EVENT, changed);
};

/** The variant on screen. The server cannot know it, so anything drawn from it must also look right as "light" for one frame. */
export const useTheme = () => useSyncExternalStore(subscribe, read, () => "light" as const);

export function setTheme(theme: Theme, from?: Element) {
  const apply = () => {
    const el = root();
    if (el) el.dataset.theme = theme;
    try { localStorage.setItem(THEME_KEY, theme); } catch { /* private window: it lasts until the tab closes */ }
    flushSync(() => dispatchEvent(new Event(EVENT)));
  };
  if (!from || !document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();

  const box = from.getBoundingClientRect();
  const x = box.left + box.width / 2, y = box.top + box.height / 2;
  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(apply).ready.then(() => {
    document.documentElement.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
      { duration: 420, easing: "cubic-bezier(.22, 1, .36, 1)", pseudoElement: "::view-transition-new(root)" },
    );
  }, () => {}); // a second press during the change skips the animation, not the change
}
