"use client";

import { useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent } from "react";

export interface SegmentedProps<T extends string> {
  /** Names the group for screen readers. */
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  /** Stretch across the parent with equal options. */
  full?: boolean;
  className?: string;
}

/** House pattern 4: one green pill that glides to the chosen option, front edge first. */
export function Segmented<T extends string>({ label, options, value, onChange, full, className }: SegmentedProps<T>) {
  const root = useRef<HTMLDivElement>(null);
  const lamp = useRef<HTMLDivElement>(null);
  const last = useRef(-1);
  const at = options.findIndex((o) => o.value === value);

  useLayoutEffect(() => {
    const el = root.current, pill = lamp.current;
    if (!el || !pill) return;
    const place = () => {
      const on = el.querySelector<HTMLElement>('[aria-checked="true"]');
      if (!on) return;
      const box = pill.getBoundingClientRect(), b = on.getBoundingClientRect();
      pill.style.setProperty("--cabin-l", `${b.left - box.left}px`);
      pill.style.setProperty("--cabin-r", `${box.right - b.right}px`);
    };
    // The first time, the observer places it: it reports before the paint, and not at all while the bar is in a part of the page that is not laid out yet.
    // Measuring here would lay that part out just for this.
    let width = -1;
    if (last.current >= 0) {
      if (last.current !== at) el.dataset.dir = at > last.current ? "right" : "left"; // no glide on first paint or on resize
      place();
      width = el.clientWidth;
    }
    last.current = at;
    const watch = new ResizeObserver(() => {
      if (el.clientWidth === width) return; // it also reports once on observe, which would cut the glide short
      width = el.clientWidth;
      delete el.dataset.dir;
      place();
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [at, options]);

  const onKey = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    const to = e.key === "Home" ? 0 : e.key === "End" ? options.length - 1 : step ? (at + step + options.length) % options.length : -1;
    if (to < 0) return;
    e.preventDefault();
    onChange(options[to].value);
    root.current?.querySelectorAll<HTMLElement>('[role="radio"]')[to]?.focus();
  };

  return (
    <div ref={root} className={`c-seg ${className ?? ""}`} role="radiogroup" aria-label={label} data-full={full ? "" : undefined} style={{ "--n": options.length } as CSSProperties} onKeyDown={onKey}>
      <div className="c-seg-row">
        {options.map((o) => (
          <button key={o.value} type="button" role="radio" aria-checked={o.value === value} tabIndex={o.value === value ? 0 : -1} className="c-seg-opt" onClick={() => onChange(o.value)}>{o.label}</button>
        ))}
      </div>
      <div ref={lamp} className="c-seg-row c-seg-on" aria-hidden>
        {options.map((o) => <span key={o.value} className="c-seg-opt">{o.label}</span>)}
      </div>
    </div>
  );
}
