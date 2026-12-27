"use client";

import { useEffect, useState } from "react";

/* What the page will need further down (her sitting body, pictures, type, the layout of the sections) costs a frame or more when it lands in the
   middle of a scroll. So it is got ready while the visitor is still looking at the first picture: one piece at a time, each in an idle moment, and
   never within `HUSH` ms of a scroll. Nothing depends on it: whoever scrolls at once gets each piece on the way, as before. */

const HUSH = 400, LONGEST = 3000; // ms. A piece that waits for the network holds the others up for `LONGEST` at most
/** What comes first: her body, then what has to be fetched, then the sections' layout, and last the rehearsal, which draws it all once. */
export const TURN = { body: 0, fetch: 1, layout: 2, rehearse: 3 } as const;
interface Piece { turn: number; run: () => unknown }

const queue: Piece[] = [];
let open = false, busy = false, scrolled = -HUSH, listening = false;
const pause = (ms: number) => new Promise<void>((next) => setTimeout(next, ms));
const idle = () => new Promise<void>((next) => ("requestIdleCallback" in window ? requestIdleCallback(() => next(), { timeout: 2000 }) : setTimeout(next, 50)));

async function work() {
  if (busy || !open) return;
  busy = true;
  while (queue.length) {
    await idle();
    const wait = scrolled + HUSH - performance.now();
    if (wait > 0) { await pause(wait); continue; }
    const next = queue.reduce<Piece | undefined>((a, b) => (a && a.turn <= b.turn ? a : b), undefined);
    if (!next) break;
    queue.splice(queue.indexOf(next), 1);
    try { await Promise.race([next.run(), pause(LONGEST)]); } catch { /* it will be asked for again where it is needed */ }
  }
  busy = false;
}

/** The scene is up and she is in it: the work may begin. Whatever happens it begins twelve seconds after the page has loaded. */
export function settled() { if (!open) { open = true; void work(); } }

/** Runs `run` once in a calm moment, in its turn. Returns a function that takes it back. */
export function whenCalm(turn: number, run: () => unknown) {
  if (!listening) {
    listening = true;
    addEventListener("scroll", () => { scrolled = performance.now(); }, { passive: true });
    const later = () => { setTimeout(settled, 12000); };
    if (document.readyState === "complete") later(); else addEventListener("load", later, { once: true });
  }
  const piece = { turn, run };
  queue.push(piece);
  void work();
  return () => { const at = queue.indexOf(piece); if (at >= 0) queue.splice(at, 1); };
}

/** False until its turn in a calm moment has come, then true for good. */
export function useCalm(turn: number) {
  const [ready, setReady] = useState(false);
  useEffect(() => whenCalm(turn, () => setReady(true)), [turn]);
  return ready;
}
