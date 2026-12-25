"use client";

import { animate, motion, useMotionValue, useReducedMotion, useSpring, useTransform, useVelocity } from "motion/react";
import { useRef, type KeyboardEvent } from "react";
import { SETTLE } from "./motion";
import { Peg } from "./Peg";
import { PEOPLE, type PegId } from "./people";

const STEP = 24;

/** House pattern 9, for play: pick the figure up and it swings behind your hand, then settles where you put it. */
export function DragPeg({ who = "arjun" }: { who?: PegId }) {
  const box = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const x = useMotionValue(0), y = useMotionValue(0);
  const rotate = useSpring(useTransform(useVelocity(x), [-1400, 0, 1400], [15, 0, -15], { clamp: true }), SETTLE);

  const nudge = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] }[e.key];
    const area = box.current;
    if (!d || !area) return;
    e.preventDefault();
    // The figure starts in the middle, so it may travel half the spare room each way.
    const roomX = (area.clientWidth - e.currentTarget.offsetWidth) / 2, roomY = (area.clientHeight - e.currentTarget.offsetHeight) / 2;
    animate(x, Math.max(-roomX, Math.min(roomX, x.get() + d[0])), SETTLE);
    animate(y, Math.max(-roomY, Math.min(roomY, y.get() + d[1])), SETTLE);
  };

  return (
    <div ref={box} className="c-dragbox">
      <motion.div className="c-dragpeg" drag dragConstraints={box} dragElastic={0.15} dragTransition={{ bounceStiffness: 260, bounceDamping: 20, power: 0.25 }}
        whileDrag={{ scale: 1.06 }} style={{ x, y, rotate: still ? 0 : rotate }}
        tabIndex={0} role="group" aria-label={`${PEOPLE[who].name}, a figure you can pick up. Drag it, or move it with the arrow keys.`} onKeyDown={nudge}>
        <Peg who={who} size={72} />
      </motion.div>
    </div>
  );
}
