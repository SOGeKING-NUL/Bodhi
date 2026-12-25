"use client";

import type { MouseEvent } from "react";
import { Button, Sheet, cx, useLabName } from "../_ui";

export const HOME = "/lab/admit/home";

/** The tear-off part of an admit card: ADMIT ONE, or the name once it has been typed, and the way in. `lone` is the one left on the desk at the end of the page. */
export function Stub({ onStart, lone }: { onStart?: (e: MouseEvent<HTMLElement>) => void; lone?: boolean }) {
  const name = useLabName();
  return (
    <Sheet as="div" perforated="top" tilt={lone ? 1 : undefined} className={cx("lp-stub", lone && "lp-stub--lone")}>
      <p className="lp-stub__one">Admit {name || "one"} · <span lang="hi">प्रवेश</span></p>
      <Button size="lg" href={HOME} onClick={onStart}>Start practising</Button>
    </Sheet>
  );
}
