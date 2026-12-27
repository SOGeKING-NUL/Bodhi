"use client";

import { Component, createRef, type FormHTMLAttributes, type Ref } from "react";
import { flushSync } from "react-dom";

/* When something opens, closes or arrives, whatever has to make room slides to its new place instead of jumping there.
   The layout changes once; only `translate` is animated, from where each part is on the screen now, so a change can be taken back midway. */

type Point = readonly [x: number, y: number];
type Places = Map<Element | null, Point>;
const HERE: Point = [0, 0];
const less = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];

const places = (parts: Iterable<HTMLElement>): Places => new Map(Array.from(parts, (el) => { const b = el.getBoundingClientRect(); return [el, [b.left, b.top]]; }));
const sliding = (el: HTMLElement) => el.getAnimations().filter((a) => a.id === "glide");
/** How far a part still is from its place. */
const offset = (el: HTMLElement): Point => { const [x, y] = getComputedStyle(el).translate.split(" ").map((v) => parseFloat(v) || 0); return [x ?? 0, y ?? 0]; };

/** The layout has changed: slide everything in `now` from where it was. A part may hold other parts. */
function slide(before: Places, now: Places) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const jumped: Places = new Map();
  const moves: [HTMLElement, Point][] = [];
  const seen = (top: number, height: number) => top < innerHeight && top + height > 0;
  // Everything is read before anything is written, so this costs one layout however many parts there are.
  for (const [part, at] of now) {
    const el = part as HTMLElement, was = before.get(el);
    const jump = was ? less(was, at) : HERE;
    jumped.set(el, jump);
    let holder = el.parentElement;
    while (holder && !jumped.has(holder)) holder = holder.parentElement;
    const own = less(jump, jumped.get(holder) ?? HERE); // a part inside another part is carried by it
    // Nobody sees the rest of a long page move, so it does not have to.
    if (Math.hypot(...own) > 0.5 && (seen(at[1], el.offsetHeight) || (was && seen(was[1], el.offsetHeight)))) moves.push([el, sliding(el).length ? less(own, less(HERE, offset(el))) : own]);
  }
  for (const [el, [x, y]] of moves) {
    sliding(el).forEach((a) => a.cancel());
    el.animate({ translate: [`${x}px ${y}px`, "0 0"] }, { id: "glide", duration: 320, easing: "cubic-bezier(.32, .72, 0, 1)" }); // --t-slow, --ease-glide
  }
}

/** Change `el` (open it, close it) and slide everything that comes after it, on every level up to the page. For something that opens deep inside a page that does not render again. */
export function makeRoom(el: HTMLElement | null, change: () => void) {
  const after: HTMLElement[] = [];
  for (let up = el; up && !up.matches("main, body"); up = up.parentElement) {
    for (let next = up.nextElementSibling; next; next = next.nextElementSibling) after.push(next as HTMLElement);
  }
  const before = places(after);
  flushSync(change);
  slide(before, places(after));
}

interface GlideProps extends FormHTMLAttributes<HTMLElement> {
  as?: "div" | "form" | "section";
  /** Which parts slide, as a selector inside this element. Its children, if left out. */
  parts?: string;
}

/** A container whose parts slide whenever it renders with a different layout: a form where errors, choices and folds come and go. */
export class Glide extends Component<GlideProps> {
  private host = createRef<HTMLElement>();
  private parts = () => places(this.host.current?.querySelectorAll<HTMLElement>(this.props.parts ?? ":scope > *") ?? []);

  getSnapshotBeforeUpdate() { return this.parts(); }
  componentDidUpdate(_props: GlideProps, _state: unknown, before: Places) { slide(before, this.parts()); }

  render() {
    const { as: Tag = "div", parts: _parts, ...rest } = this.props;
    return <Tag ref={this.host as Ref<never>} {...rest} />;
  }
}
