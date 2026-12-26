"use client";

import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useSpring, useTransform, useVelocity } from "motion/react";
import { useEffect, useId, useRef, type PointerEvent } from "react";
import { CATCH, SETTLE } from "./motion";

export interface TiltSliderProps {
  label: string;
  value: number;
  /** Once, when it is let go or a key moves it. */
  onChange: (value: number) => void;
  /** Every frame it moves, with the exact value, for something that follows the hand. Write to a style here, not to state. */
  onSlide?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  format?: (value: number) => string;
}

const THUMB = 24;
const within = (f: number) => Math.min(1, Math.max(0, f));

/**
 * House pattern 9. The thumb, the fill and the value tag hang on one number, `f` (0 to 1), written straight from the hand.
 * It moves freely while it is held and springs to the nearest step when it is let go. The tag leans with the speed and swings upright.
 * A native range input underneath takes the keys and speaks to screen readers; nothing here renders while it moves.
 */
export function TiltSlider({ label, value, onChange, onSlide, min = 0, max = 100, step = 1, format = String }: TiltSliderProps) {
  const id = useId();
  const still = useReducedMotion();
  const input = useRef<HTMLInputElement>(null), tag = useRef<HTMLSpanElement>(null);
  const place = (v: number) => (v - min) / (max - min);
  const nearest = (at: number) => min + Math.round((within(at) * (max - min)) / step) * step;

  const f = useMotionValue(place(value));
  // The fill and the run that carries the thumb both hang back from the far end, so nothing ever sticks out past it.
  const x = useTransform(f, (at) => `${(within(at) - 1) * 100}%`);
  const rotate = useSpring(useTransform(useVelocity(f), [-1.6, 0, 1.6], [-14, 0, 14]), SETTLE);

  // Where the pointer is along the track, and how far the thumb is from it: the grip if it was taken by the thumb, or a gap that closes.
  const hand = useRef<{ id: number; left: number; run: number; at: number } | null>(null);
  const gap = useMotionValue(0);
  const follow = () => { if (hand.current) f.set(within(hand.current.at + gap.get())); };
  useMotionValueEvent(gap, "change", follow);

  const goal = useRef(value), shown = useRef(value);
  useMotionValueEvent(f, "change", (at) => {
    const near = nearest(at);
    if (near !== shown.current && tag.current) { shown.current = near; tag.current.textContent = format(near); }
    onSlide?.(min + within(at) * (max - min));
  });

  const go = (to: number, how: typeof SETTLE | typeof CATCH) => {
    goal.current = to;
    if (input.current) input.current.value = String(to);
    if (still) f.jump(place(to)); else animate(f, place(to), how);
    if (to !== value) onChange(to);
  };
  useEffect(() => { if (goal.current !== value && !hand.current) go(value, CATCH); });

  const take = (e: PointerEvent<HTMLDivElement>) => {
    if (hand.current || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const box = e.currentTarget.getBoundingClientRect();
    const left = box.left + THUMB / 2, run = box.width - THUMB, at = (e.clientX - left) / run;
    f.stop();
    gap.jump(f.get() - at);
    hand.current = { id: e.pointerId, left, run, at };
    const gripped = Math.abs(gap.get()) * run <= THUMB / 2 + 2 || tag.current?.contains(e.target as Node);
    if (!gripped) { if (still) { gap.jump(0); follow(); } else animate(gap, 0, CATCH); }
  };
  const move = (e: PointerEvent) => {
    if (hand.current?.id !== e.pointerId) return;
    hand.current.at = (e.clientX - hand.current.left) / hand.current.run;
    follow();
  };
  const drop = (e: PointerEvent) => {
    if (hand.current?.id !== e.pointerId) return;
    hand.current = null;
    gap.stop();
    go(nearest(f.get()), SETTLE);
    input.current?.focus({ preventScroll: true });
  };

  return (
    <div className="c-slider">
      <label htmlFor={id}>{label}</label>
      <div className="c-slider-track" onPointerDown={take} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop}>
        <input ref={input} id={id} type="range" min={min} max={max} step={step} defaultValue={value} aria-valuetext={format(value)} onChange={(e) => go(Number(e.target.value), CATCH)} />
        <span className="c-slider-rail"><motion.span style={{ x }} /></span>
        <motion.span className="c-slider-run" style={{ x }} aria-hidden>
          <span className="c-slider-thumb" />
          <motion.span ref={tag} className="c-slider-tag" style={{ rotate: still ? 0 : rotate, minWidth: `${Math.max(format(min).length, format(max).length)}ch` }}>{format(value)}</motion.span>
        </motion.span>
      </div>
    </div>
  );
}
