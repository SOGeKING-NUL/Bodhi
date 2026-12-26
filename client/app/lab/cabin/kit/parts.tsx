"use client";

import { useEffect, useMemo, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import type { Theme } from "../../_theme/useTheme";
import { setOf } from "../_ui";

/** One chapter: its name and what to know about it, then the specimens. */
export function Chapter({ id, title, note, children }: { id: string; title: string; note: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="pk-chapter" aria-labelledby={`${id}-h`}>
      <header className="pk-head">
        <h2 id={`${id}-h`} className="c-title">{title}</h2>
        <p className="c-lead">{note}</p>
      </header>
      {children}
    </section>
  );
}

/** One specimen or a family of them: the name in the margin, the thing itself on the sheet. `wide` gives the thing the full width. */
export function Block({ title, note, wide, children }: { title: string; note?: ReactNode; wide?: boolean; children: ReactNode }) {
  return (
    <div className="pk-block" data-wide={wide ? "" : undefined}>
      <div className="pk-margin"><h3>{title}</h3>{note && <p>{note}</p>}</div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export type Show = "hover" | "focus" | "press" | "held" | "open";

/** A specimen and its caption. With `show` it is held in that state and taken out of the tab order: a picture of the state, not a control. */
export function Spec({ name, show, children, className = "" }: { name: ReactNode; show?: Show; children: ReactNode; className?: string }) {
  return (
    <figure className={`pk-spec ${className}`}>
      <div data-show={show} inert={!!show}>{children}</div>
      <figcaption>{name}</figcaption>
    </figure>
  );
}

/** Equal columns: `n` across on a desk, `sm` across on a phone. */
export function Grid({ n = 2, sm = 1, children }: { n?: number; sm?: number; children: ReactNode }) {
  return <div className="pk-grid" style={{ "--n": n, "--sm": sm } as CSSProperties}>{children}</div>;
}

export type ReadColour = (name: string) => string;

const lab = () => document.querySelector<HTMLElement>("[data-lab]");
const watchPalette = (changed: () => void) => { const w = new MutationObserver(changed); const el = lab(); if (el) w.observe(el, { attributeFilter: ["data-palette"] }); return () => w.disconnect(); };
/** The colour option the page is in, or "" until there is a page to ask. */
const usePalette = () => useSyncExternalStore(watchPalette, () => lab()?.dataset.palette ?? "green", () => "");

/** The palette as it is at one time of day, read out of the page's own style sheets, so there is no second copy of any colour here. */
function paletteAt(time: Theme, palette: string): CSSProperties {
  const is: Record<string, string> = { theme: time, palette };
  const rules: [weight: number, style: CSSStyleDeclaration][] = [];
  for (const sheet of Array.from(document.styleSheets)) for (const rule of Array.from(sheet.cssRules)) {
    if (!(rule instanceof CSSStyleRule)) continue;
    for (const one of rule.selectorText.split(/,\s*/)) {
      const asked = /^html:has\(\[data-lab\]((?:\[data-\w+="?\w+"?\])*)\)$/.exec(one);
      const all = asked && Array.from(asked[1].matchAll(/data-(\w+)="?(\w+)/g));
      if (all?.every(([, key, value]) => is[key] === value)) rules.push([all.length, rule.style]);
    }
  }
  const out: Record<string, string> = {};
  for (const [, style] of rules.sort((x, y) => x[0] - y[0])) for (const name of Array.from(style)) if (name.startsWith("--b-")) out[name] = style.getPropertyValue(name);
  return out;
}

/** A piece of the page at one time of day, whatever time the page itself is in. Children may read the palette as it is on that piece, so a label can never be out of date. */
export function Lit({ time, className = "", children }: { time: Theme; className?: string; children: ReactNode | ((colour: ReadColour) => ReactNode) }) {
  const palette = usePalette();
  const { colours, room } = useMemo(() => palette
    ? { colours: paletteAt(time, palette), room: Object.fromEntries(Object.entries(setOf(time)).map(([k, v]) => [`--s-${k}`, v])) as CSSProperties }
    : { colours: {}, room: {} }, [time, palette]);
  const colour: ReadColour = (name) => String((colours as Record<string, string>)[`--b-${name}`] ?? "").trim().toUpperCase();
  return (
    <div data-theme={time} className="grid min-w-0">
      {/* The class repeats so that Cabin's own colour names are worked out again from these. */}
      <div className={`t-cabin pk-lit ${className}`} style={{ ...colours, ...room, colorScheme: time === "dark" ? "dark" : "light" }}>
        {typeof children === "function" ? children(colour) : children}
      </div>
    </div>
  );
}

const brightness = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** WCAG contrast of two solid colours, as "15.6:1". */
export const contrast = (a: string, b: string) => {
  if (!a || !b) return "";
  const [lo, hi] = [brightness(a), brightness(b)].sort((x, y) => x - y);
  return `${((hi + 0.05) / (lo + 0.05)).toFixed(1)}:1`;
};

/** True while the element is on screen. */
export function useNear() {
  const [el, ref] = useState<HTMLElement | null>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!el) return;
    const watch = new IntersectionObserver(([e]) => setNear(e.isIntersecting));
    watch.observe(el);
    return () => watch.disconnect();
  }, [el]);
  return [ref, near] as const;
}
