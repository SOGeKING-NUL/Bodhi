"use client";

import { useEffect, useRef, useState } from "react";
import { cx } from "./cx";

export interface TypedCaptionProps {
  text: string;
  /** typing speed; about the pace of speech by default */
  wordsPerMinute?: number;
  /** show it all at once */
  instant?: boolean;
  onDone?: () => void;
  className?: string;
}

/** The speaker's words, typed word by word. Space for the whole sentence is kept from the first word, so nothing below it moves. */
export function TypedCaption({ text, wordsPerMinute = 170, instant, onDone, className }: TypedCaptionProps) {
  const words = text.split(/\s+/).filter(Boolean);
  const [shown, setShown] = useState(instant ? words.length : 0);
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; });

  useEffect(() => {
    const total = text.split(/\s+/).filter(Boolean).length;
    if (instant || matchMedia("(prefers-reduced-motion: reduce)").matches) { setShown(total); done.current?.(); return; }
    let n = 0;
    setShown(0);
    const timer = setInterval(() => {
      setShown(++n);
      if (n >= total) { clearInterval(timer); done.current?.(); }
    }, 60000 / wordsPerMinute);
    return () => clearInterval(timer);
  }, [text, instant, wordsPerMinute]);

  return (
    <p className={cx("caption", className)}>
      <span className="sr" aria-live="polite">{text}</span>
      <span aria-hidden>{words.map((w, i) => <span key={i} data-off={i >= shown || undefined}>{w} </span>)}</span>
    </p>
  );
}
