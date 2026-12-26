"use client";

import { useEffect, useRef, useState } from "react";
import { ButtonLink, DeskLamp, Magnetic } from "../_ui";

/** The end: the lamp is still off when you get here, and comes on when you see it. `start` is where the button leads. */
export function Close({ start = "/lab/cabin/home" }: { start?: string }) {
  const lamp = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = lamp.current;
    if (!el) return;
    const watch = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); watch.disconnect(); } }, { threshold: 0.9 });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return (
    <section className="cl-close" aria-labelledby="cl-close">
      <h2 id="cl-close" className="c-display">The cabin is open.</h2>
      <p className="c-lead">All you need is a microphone. Your resume and camera are optional.</p>
      <Magnetic><ButtonLink href={start} prefetch={false} size="lg">Start practising</ButtonLink></Magnetic>
      <div ref={lamp} className="cl-close-lamp"><DeskLamp on={on} level={1} width={440} /></div>
      <div className="cl-close-desk" aria-hidden />
    </section>
  );
}
