"use client";

import { createContext, useEffect, useState, type RefObject } from "react";

/** Whether the pictures of people under this may be fetched yet. SVG pictures cannot load lazily, so a section far down a page holds its own back. */
export const PicturesReady = createContext(true);

/** False until `el` comes within 1000px of the window, then true for good. */
export function useNear(el: RefObject<HTMLElement | null>) {
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!el.current) return;
    const watch = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); watch.disconnect(); } }, { rootMargin: "1000px 0px" });
    watch.observe(el.current);
    return () => watch.disconnect();
  }, [el]);
  return near;
}
