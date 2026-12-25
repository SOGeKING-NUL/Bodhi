"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button, type ButtonProps } from "./Button";
import { cx } from "./cx";

export interface MenuItem { label: string; onSelect: () => void; danger?: boolean }
export interface MenuProps {
  /** what the trigger button says */
  trigger: ReactNode;
  items: readonly MenuItem[];
  /** which corner of the trigger the slip unfolds from */
  align?: "start" | "end";
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
}

/** Pattern 7. A notice slip that unfolds from the corner of its trigger. Arrow keys, Home, End and Escape work. */
export function Menu({ trigger, items, align = "start", variant = "secondary", size = "sm", className }: MenuProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  const item = (i: number) => root.current?.querySelectorAll<HTMLElement>("[role=menuitem]")[(i + items.length) % items.length];
  const close = (refocus: boolean) => { setOpen(false); if (refocus) root.current?.querySelector<HTMLElement>(".btn")?.focus(); };

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const at = Array.from(root.current?.querySelectorAll("[role=menuitem]") ?? []).indexOf(document.activeElement as Element);
    if (e.key === "Escape" && open) { e.stopPropagation(); close(true); }
    else if (e.key === "Tab") setOpen(false);
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const down = e.key === "ArrowDown";
      if (!open) setOpen(true);
      // the slip is still inert on the frame it opens, so focus waits one frame
      requestAnimationFrame(() => item(at < 0 ? (down ? 0 : -1) : at + (down ? 1 : -1))?.focus());
    } else if (open && (e.key === "Home" || e.key === "End")) { e.preventDefault(); item(e.key === "Home" ? 0 : -1)?.focus(); }
  };

  return (
    <div ref={root} className={cx("menu", align === "end" && "menu--end", className)} data-open={open || undefined} onKeyDown={onKeyDown}>
      <Button variant={variant} size={size} aria-haspopup="menu" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>{trigger}</Button>
      <div id={id} role="menu" className="menu__slip" inert={!open}>
        {items.map((it) => (
          <button key={it.label} type="button" role="menuitem" tabIndex={-1} className={cx("menu__item", it.danger && "menu__item--danger")} onClick={() => { close(true); it.onSelect(); }}>{it.label}</button>
        ))}
      </div>
    </div>
  );
}
