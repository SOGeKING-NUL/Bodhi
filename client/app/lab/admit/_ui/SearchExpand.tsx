"use client";

import { useEffect, useRef } from "react";
import { cx } from "./cx";
import { Magnifier } from "./Icons";

export interface SearchExpandProps { value: string; onChange: (value: string) => void; label?: string; placeholder?: string; className?: string }

/** Pattern 8. A magnifier that unrolls into a ruled line. "/" or Ctrl+K opens it; it never rolls back up while it holds text. */
export function SearchExpand({ value, onChange, label = "Search", placeholder = "Search", className }: SearchExpandProps) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const open = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      if ((e.key === "/" && !typing) || (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey))) { e.preventDefault(); input.current?.focus(); }
    };
    addEventListener("keydown", open);
    return () => removeEventListener("keydown", open);
  }, []);
  return (
    <label className={cx("search", className)}>
      <Magnifier />
      {/* the single space keeps :placeholder-shown working when no placeholder is wanted */}
      <input ref={input} type="search" aria-label={label} placeholder={placeholder || " "} value={value} onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Escape") { onChange(""); e.currentTarget.blur(); } }} />
      <kbd aria-hidden>/</kbd>
    </label>
  );
}
