"use client";

import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/** House pattern 8: the round search button unrolls into a field. "/" or Ctrl+K opens it; it never closes while it holds text. */
export function SearchExpand({ value, onChange, placeholder = "Search", label = "Search" }: { value: string; onChange: (value: string) => void; placeholder?: string; label?: string }) {
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const wide = open || value !== "";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName);
      if ((e.key === "/" && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")) { e.preventDefault(); input.current?.focus(); }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  return (
    <label className="c-search" data-open={wide ? "" : undefined}>
      <Search aria-hidden />
      <input ref={input} type="search" value={value} placeholder={placeholder} aria-label={label}
        onChange={(e) => onChange(e.target.value)} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}
        onKeyDown={(e) => { if (e.key === "Escape") { onChange(""); e.currentTarget.blur(); } }} />
      <kbd aria-hidden>/</kbd>
    </label>
  );
}
