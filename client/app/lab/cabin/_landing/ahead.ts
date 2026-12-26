"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** The typefaces of the sections further down: [the variable that names it, how it is set there, a letter it has to have]. */
const FACES = [["--f-archivo", "400", "A"], ["--f-courier", "400", "A"], ["--f-kalam", "700", "7"], ["--font-hindi", "700", "ह"]] as const;

/**
 * What the visitor will want next is fetched once the scene has had the start to itself: the page behind the buttons, and the type of the
 * sections below, so that none of it changes in front of them. The links themselves say `prefetch={false}`. Whoever scrolls down before that gets it on the way.
 */
export function useAhead(next: string) {
  const router = useRouter();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const ask = () => {
      router.prefetch(next);
      const paper = document.querySelector(".cl-notes .t-paper");
      if (!paper) return;
      const css = getComputedStyle(paper);
      for (const [name, weight, letter] of FACES) void document.fonts.load(`${weight} 16px ${css.getPropertyValue(name)}`, letter).catch(() => {});
    };
    const later = () => { timer = setTimeout(() => ("requestIdleCallback" in window ? requestIdleCallback(ask, { timeout: 5000 }) : ask()), 5000); };
    if (document.readyState === "complete") later(); else addEventListener("load", later, { once: true });
    return () => { clearTimeout(timer); removeEventListener("load", later); };
  }, [next, router]);
}
