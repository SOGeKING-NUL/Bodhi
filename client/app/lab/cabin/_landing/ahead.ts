"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { TURN, whenCalm } from "../_scene/calm";

/**
 * What the visitor will want next is got ready in calm moments, once the scene has had the start to itself (calm.ts): the page behind the buttons, whose
 * links say `prefetch={false}`, and the sections below. Those are laid out only when they come near (landing.css), which falls in the last third of the
 * pinned scroll and costs a frame or more each. Here each is laid out for good while nobody scrolls; that also makes the browser fetch the type they are set in.
 */
export function useAhead(next: string) {
  const router = useRouter();
  useEffect(() => {
    const plans = [whenCalm(TURN.fetch, () => router.prefetch(next))];
    for (const section of document.querySelectorAll<HTMLElement>(".cl-rest > section")) {
      plans.push(whenCalm(TURN.layout, () => {
        section.style.contentVisibility = "visible";
        void section.offsetHeight; // now, and not in the next frame
        return document.fonts.ready;
      }));
    }
    return () => plans.forEach((cancel) => cancel());
  }, [next, router]);
}
