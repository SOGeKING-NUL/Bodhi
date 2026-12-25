"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cx } from "./cx";

/** A phrase under the highlighter. `view` swipes it in when it scrolls into sight; `hover` when its `.hl-host` ancestor is hovered or focused; `on` is always marked. */
export function Highlight({ children, when = "view", className }: { children: ReactNode; when?: "view" | "hover" | "on"; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || when !== "view") return;
    const seen = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { el.dataset.on = ""; seen.disconnect(); } }, { rootMargin: "0px 0px -12% 0px", threshold: 1 });
    seen.observe(el);
    return () => seen.disconnect();
  }, [when]);
  return <mark ref={ref} className={cx("hl", className)} data-on={when === "on" ? "" : undefined}>{children}</mark>;
}
