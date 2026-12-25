"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export interface MenuItem { label: string; href?: string; onSelect?: () => void; danger?: boolean }
export interface MenuProps {
  /** What the trigger is for, read by screen readers: "Account". */
  label: string;
  /** What the trigger shows. */
  trigger: ReactNode;
  items: readonly MenuItem[];
  /** Which edge of the trigger the menu hangs from, and so the corner it grows out of. */
  align?: "start" | "end";
  triggerClassName?: string;
}

/** House pattern 7: the menu grows out of the corner nearest its trigger. */
export function Menu({ label, trigger, items, align = "end", triggerClassName = "c-btn" }: MenuProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  const entries = () => Array.from(root.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);

  useEffect(() => {
    if (!open) return;
    entries()[0]?.focus();
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const close = (refocus: boolean) => { setOpen(false); if (refocus) button.current?.focus(); };
  const onKey = (e: KeyboardEvent) => {
    if (!open) return;
    const all = entries(), i = all.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: (i + 1) % all.length, ArrowUp: (i - 1 + all.length) % all.length, Home: 0, End: all.length - 1 }[e.key];
    if (to != null) { e.preventDefault(); all[to]?.focus(); }
    else if (e.key === "Escape") { e.preventDefault(); close(true); }
    else if (e.key === "Tab") setOpen(false);
  };

  return (
    <div ref={root} className="c-menu" data-align={align} onKeyDown={onKey}>
      <button ref={button} type="button" className={triggerClassName} data-kind="quiet" aria-haspopup="menu" aria-expanded={open} aria-controls={id} aria-label={label} onClick={() => setOpen(!open)}>{trigger}</button>
      <div id={id} role="menu" aria-label={label} className="c-menu-list" data-open={open ? "" : undefined} inert={!open}>
        {items.map((item) => item.href
          ? <Link key={item.label} href={item.href} role="menuitem" tabIndex={-1} data-danger={item.danger ? "" : undefined} onClick={() => setOpen(false)}>{item.label}</Link>
          : <button key={item.label} type="button" role="menuitem" tabIndex={-1} data-danger={item.danger ? "" : undefined} onClick={() => { close(true); item.onSelect?.(); }}>{item.label}</button>)}
      </div>
    </div>
  );
}
