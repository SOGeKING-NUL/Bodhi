import type { Landing, Screen } from "./aim";
import { lay } from "./filmPlane";
import type { Answer, Ask } from "./filmReel";
import { frameAt, STRETCHES } from "./timeline";

/* Plays the phones' film on a canvas. In Chromium all of this runs in a worker (filmWorker.ts) and draws from there, so that the page's own thread is left
   with one short message a frame; elsewhere it runs on the page, and only the pictures are opened in the worker.
   A frame is a few pictures laid on one plane (filmPlane.ts says where that plane is on this screen): a plate, which is the whole room, and over it the patches
   that differ. Each time of day has a list of all there is, and three files of pictures: the one the scene opens on; one frame in four; the rest.
   The pictures round the playhead are opened ahead of time. What is shown is always the nearest frame whose pictures are open, so it is never blank. */

/** The list, as pack.py writes it. Pictures: x, y, width, height on the plane, then bytes. Frames: p, the plane, then its pictures from the bottom up, each a number or [number, how solid]. */
interface Book {
  files: [string, string, string];
  from: number[];
  pictures: [number, number, number, number, number][];
  planes: [number, number, number, number, number][];
  frames: [number, number, ...(number | [number, number])[]][];
  /** Her head, to lay over any frame in which she sits: nodding and speaking (from the top of the nod to the bottom; null is as the frame has it), and with her eyes shut. */
  heads: Record<"lit" | "seat", { calm: (number | null)[]; speak: (number | null)[]; blink: number; restBlink: number }>;
}
/** The list as it was sent, what its pictures are ("image/avif"), and the address of the folder they are in. */
export interface Film { list: string; type: string; folder: string }
/** What the page tells the player: any part of it, at any time. */
export interface Say {
  canvas?: HTMLCanvasElement | OffscreenCanvas;
  size?: Pick<Screen, "width" | "height" | "box"> & { dpr: number };
  /** Scroll progress, 0 to 1. */
  p?: number;
  land?: Landing | null;
  /** Off the screen, or put away, it holds one frame only. */
  near?: boolean;
  /** One frame, for visitors who want no motion. */
  still?: boolean;
  film?: Film;
  /** Draw it once more: the browser may have emptied the canvas. */
  again?: boolean;
}
/** `drawn`: the first frame is on the canvas. `lost`: the film is not coming, and the canvas is empty. */
export type Heard = "drawn" | "lost";
/** Makes what fetches and opens the pictures (filmReel.ts), here or in a worker of its own. */
export type Source = (hear: (answer: Answer) => void) => { ask: (ask: Ask) => void; close: () => void };

const MB = 1e6, WINDOW = 68 * MB, KEPT = 90 * MB; // open pictures: how many are asked for round the playhead, and how many may be held before the oldest go
interface Shot { p: number; scale: number; layers: [number, number][] }
type Reel = ReturnType<typeof open>;

const nearest = (shots: Shot[], p: number, ok: (s: Shot) => boolean) => shots.reduce<Shot | undefined>((a, b) => (ok(b) && (!a || Math.abs(b.p - p) < Math.abs(a.p - p)) ? b : a), undefined);

/** Opens the film of one time of day. `news` is called when there is more of it to show, `failed` if there never will be. */
function open({ list, type, folder }: Film, still: boolean, source: Source, news: () => void, failed: () => void) {
  const book = JSON.parse(list) as Book, { files, from, pictures, heads } = book, held = new Map<number, ImageBitmap>();
  const shots = book.frames.map(([p, plane, ...layers]): Shot => ({ p, scale: book.planes[plane][0], layers: layers.map((l) => (typeof l === "number" ? [l, 1] : l)) }));
  const weight = (n: number) => pictures[n][2] * pictures[n][3] * 4;
  let live = true, arrived = 0, wanted = new Set<number>(), last = 0, way = 1, plan = "";

  const { ask, close } = source((m) => {
    if ("bitmap" in m) {
      if (live && wanted.has(m.picture) && !held.has(m.picture)) held.set(m.picture, m.bitmap);
      else return m.bitmap.close();
    }
    if (!live) return;
    if ("arrived" in m) arrived = Math.max(arrived, m.arrived);
    if ("failed" in m) return failed();
    news();
  });
  ask({ files: files.slice(0, still ? 2 : 3).map((f) => folder + f), type, sizes: pictures.map((p) => p[4]), from });

  return {
    held,
    /** Asks for the pictures round the playhead: every frame near it, one in two and one in four further off, more of them ahead than behind. `room` is how much may be open; the nearest frame always is. */
    look(p: number, room: number) {
      if (!arrived) return;
      if (p !== last) way = p < last ? -1 : 1; // asked again at the same place it is still going the same way
      const there = (s: Shot) => s.layers.every(([n]) => n < arrived), middle = shots.indexOf(nearest(shots, p, there)!);
      last = p;
      // a picture that is opened, or a step too small to reach another frame, changes nothing about what is wanted
      const same = [middle, way, room, arrived].join();
      if (same === plan) return;
      plan = same;
      const cost = (i: number) => { const d = (i - middle) * way; return (d < 0 ? -2 * d : d) / (i % 4 ? (i % 2 ? 1 : 2) : 4); };
      wanted = new Set();
      let sum = 0;
      for (const { s } of shots.map((s, i) => ({ s, c: cost(i) })).filter(({ s }) => there(s)).sort((a, b) => a.c - b.c)) {
        const more = s.layers.map(([n]) => n).filter((n) => !wanted.has(n));
        sum += more.reduce((a, n) => a + weight(n), 0);
        if (wanted.size && sum > room) break;
        for (const n of more) wanted.add(n);
      }
      if (room && arrived === pictures.length) for (const { calm, speak, blink, restBlink } of Object.values(heads)) for (const n of [...calm, ...speak, blink, restBlink]) if (n !== null) wanted.add(n);
      let heavy = [...held.keys()].reduce((a, n) => a + weight(n), 0);
      for (const [n, bitmap] of held) if (heavy > (room && KEPT) && !wanted.has(n)) { heavy -= weight(n); bitmap.close(); held.delete(n); }
      ask({ want: [...wanted].filter((n) => !held.has(n)) });
    },
    ready: (p: number) => nearest(shots, p, (s) => s.layers.every(([n]) => held.has(n))),
    heads: (p: number) => heads[p < STRETCHES.down[0] ? "lit" : "seat"],
    spot: (n: number): [number, number] => [pictures[n][0], pictures[n][1]],
    close() { live = false; ask({ stop: true }); close(); for (const bitmap of held.values()) bitmap.close(); held.clear(); },
  };
}

/** She is in her chair and at rest there: from then on only her head moves, and that by the clock. */
const settledIn = Object.values(frameAt(STRETCHES.down[0]).priya).join();
/** Which picture of her head to lay over the frame taken at `p`, by the same clock as the live scene's (Cabin.tsx), and in how many ms to look again. */
function face(reel: Reel, p: number): { head: number | null; again: number } {
  const { priya, speaking, down, push } = frameAt(p), t = performance.now() / 1000, shut = t % 4.6 > 4.48;
  if (Object.values(priya).join() !== settledIn || (down > 0 && down < 1) || push > 0 || (speaking > 0 && speaking < 1)) return { head: null, again: 0 };
  const { calm, speak, blink, restBlink } = reel.heads(p), nod = Math.round(2 + 2 * Math.sin(t * 5));
  if (!speaking) return { head: shut ? restBlink : null, again: ((shut ? 4.6 : 4.48) - (t % 4.6)) * 1000 + 8 };
  return { head: Math.sin(t * 11) + Math.sin(t * 17.3) > 0.3 ? speak[nod] : shut ? blink : calm[nod], again: 66 };
}

export function player(source: Source, tell: (heard: Heard) => void) {
  let canvas: Say["canvas"], ctx: CanvasRenderingContext2D | null = null, now: Reel | undefined, next: Reel | undefined, idle: ReturnType<typeof setTimeout> | undefined;
  let p = 0, near = false, still = false, asked = false, drawn = false, lost = false, dpr = 1, was = "";
  let screen: Screen = { width: 0, height: 0, box: { x: 0, y: 0, w: 0, h: 0 }, land: null, phone: true };

  const draw = () => {
    asked = false;
    if (next?.ready(p)) { now?.close(); now = next; next = undefined; was = ""; } // another time of day: the old film stays until the new one has something to show
    (next ?? now)?.look(p, still || !near ? 0 : WINDOW);
    const shot = now?.ready(p);
    if (!now || !shot || !canvas || !ctx || !screen.width) return;
    const { k, left, top } = lay(p, shot.p, screen), z = (k / shot.scale) * dpr;
    const { head, again } = still ? { head: null, again: 0 } : face(now, shot.p), over = head !== null && now.held.has(head) ? head : null, is = [shot.p, z, left, top, over].join();
    clearTimeout(idle);
    if (again && near && p < 0.985) idle = setTimeout(ask, again);
    if (is === was) return;
    was = is;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(z, 0, 0, z, left * dpr, top * dpr);
    ctx.imageSmoothingQuality = z < 0.6 ? "medium" : "low"; // the whole model is shown much smaller than it was shot
    for (const [n, solid] of over === null ? shot.layers : [...shot.layers, [over, 1] as const]) { ctx.globalAlpha = solid; ctx.drawImage(now.held.get(n)!, ...now.spot(n)); }
    if (!drawn) { drawn = true; tell("drawn"); }
  };
  const ask = () => { if (!asked) { asked = true; queueMicrotask(draw); } };
  const again = () => { was = ""; ask(); };
  const failed = () => { lost = true; close(); if (canvas) canvas.width = canvas.width; drawn = false; tell("lost"); };
  const close = () => { clearTimeout(idle); now?.close(); next?.close(); now = next = undefined; };

  return {
    say(s: Say) {
      if (s.canvas) {
        canvas = s.canvas;
        ctx = (canvas as HTMLCanvasElement).getContext("2d");
        canvas.addEventListener("contextrestored", again);
        if (lost) tell("lost"); // before there was anyone to hear it
      }
      if (s.p !== undefined) p = s.p;
      if (s.land !== undefined) screen = { ...screen, land: s.land };
      near = s.near ?? near;
      still = s.still ?? still;
      if (s.film) {
        next?.close();
        lost = false;
        try { next = open(s.film, still, source, ask, failed); } catch { return failed(); }
      }
      if (s.size && canvas) {
        ({ dpr } = s.size);
        canvas.width = Math.round(s.size.width * dpr);
        canvas.height = Math.round(s.size.height * dpr);
        screen = { ...screen, width: s.size.width, height: s.size.height, box: s.size.box };
        was = "";
        draw(); // at once: a canvas that has changed size is empty
      } else if (s.again) again();
      else ask();
    },
    close,
  };
}
