"use client";

import { useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "./cx";

export interface TabsProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: readonly { value: T; label: ReactNode }[];
  /** names the set for a screen reader */
  label: string;
  /** `tabs` switches what is shown below; `choice` picks a value (a segmented control) */
  as?: "tabs" | "choice";
  className?: string;
}

/** Pattern 4. The chosen option lies under a swipe of green; its leading edge moves first and the trailing edge catches up. */
export function Tabs<T extends string>({ value, onChange, options, label, as = "tabs", className }: TabsProps<T>) {
  const root = useRef<HTMLDivElement>(null);
  const last = useRef(-1);
  const at = Math.max(0, options.findIndex((o) => o.value === value));

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const place = () => {
      const tab = el.querySelectorAll<HTMLElement>(".tab")[at], band = el.querySelector<HTMLElement>(".tabs__hl");
      if (!tab || !band) return;
      // set on the band itself: the two lengths are registered as not inherited, so each edge can have its own timing
      band.style.setProperty("--hl-l", `${tab.offsetLeft + 4}px`);
      band.style.setProperty("--hl-r", `${band.offsetWidth - tab.offsetLeft - tab.offsetWidth + 4}px`);
    };
    el.dataset.dir = at < last.current ? "back" : "on";
    place();
    if (last.current < 0) requestAnimationFrame(() => { el.dataset.ready = ""; }); // no glide on first paint
    else el.querySelectorAll<HTMLElement>(".tab")[at]?.scrollIntoView({ block: "nearest", inline: "nearest" }); // a long row scrolls sideways on a phone
    last.current = at;
    const watch = new ResizeObserver(place);
    watch.observe(el);
    return () => watch.disconnect();
  }, [at]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    const to = e.key === "Home" ? 0 : e.key === "End" ? options.length - 1 : step ? (at + step + options.length) % options.length : -1;
    if (to < 0) return;
    e.preventDefault();
    onChange(options[to].value);
    root.current?.querySelectorAll<HTMLElement>(".tab")[to]?.focus();
  };

  const tabs = as === "tabs";
  return (
    <div ref={root} role={tabs ? "tablist" : "radiogroup"} aria-label={label} className={cx("tabs", className)} onKeyDown={onKeyDown}>
      <span className="tabs__row" role="presentation">
        <span className="tabs__hl" aria-hidden />
        {options.map((o, i) => (
          <button key={o.value} type="button" className="tab" role={tabs ? "tab" : "radio"} aria-selected={tabs ? i === at : undefined} aria-checked={tabs ? undefined : i === at}
            tabIndex={i === at ? 0 : -1} onClick={() => onChange(o.value)}>
            {o.label}
          </button>
        ))}
      </span>
    </div>
  );
}
