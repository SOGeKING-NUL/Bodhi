"use client";

import { useEffect, useState } from "react";

/** A microphone level, read as often as it changes. Use it in something small: it renders ten times a second. */
export function useLevel(read: () => number, on = true) {
  const [level, setLevel] = useState(0);
  useEffect(() => {
    if (!on) return setLevel(0);
    const tick = setInterval(() => setLevel(read()), 100);
    return () => clearInterval(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `read` may be new on every render and always reads the same microphone
  }, [on]);
  return level;
}
