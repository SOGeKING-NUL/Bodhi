"use client";

import { useEffect, useRef } from "react";
import { useTheme, type Theme } from "../../_theme/useTheme";
import type { Landing, Screen } from "./aim";
import { settled } from "./calm";
import { lay } from "./filmPlane";
import { reel, type Answer, type Ask } from "./filmReel";
import { frameAt, STRETCHES } from "./timeline";
import "./film.css";

/* The opening scene on a phone: a film of the 3D set, played by the scroll. It takes the place of Stage.tsx, and nothing of three.js is loaded.
   scripts/film/shoot.mjs makes it. A frame is a few pictures laid on one plane (filmPlane.ts says where that plane is on this screen): a plate, which is the
   whole room, and over it the patches that differ. Each time of day has two files: the first holds the plates and one frame in four, the second the rest.
   A worker fetches them and opens the pictures round the playhead ahead of time; the page's own thread only lays them on the canvas, and only when asked.
   What is shown is always the nearest frame whose pictures are open, so it is never blank. If the film does not arrive, the poster stays. */

/** What pack.py writes. Pictures: x, y, width, height on the plane, then the bytes of each kind. Frames: p, the plane, then its pictures from the bottom up, each a number or [number, how solid]. */
interface Book {
  files: Record<Kind, [string, string]>;
  first: number;
  pictures: [number, number, number, number, number, number][];
  planes: [number, number, number, number, number][];
  frames: [number, number, ...(number | [number, number])[]][];
  /** Her head, to lay over any frame in which she sits: nodding and speaking (from the top of the nod to the bottom; null is as the frame has it), and with her eyes shut. */
  heads: Record<"lit" | "seat", { calm: (number | null)[]; speak: (number | null)[]; blink: number; restBlink: number }>;
}
type Kind = "webp" | "avif";
const BOOKS: Record<Theme, () => Promise<{ default: unknown }>> = {
  light: () => import("../../../../public/film/light.json"),
  dusk: () => import("../../../../public/film/dusk.json"),
  dark: () => import("../../../../public/film/dark.json"),
};
/** Chromium opens AVIF as fast as WebP and it is a third lighter. Safari's was not tried, so it gets WebP. */
const kind = (): Kind => ("userAgentData" in navigator ? "avif" : "webp");

const MB = 1e6, WINDOW = 56 * MB, KEPT = 76 * MB; // open pictures: how many are asked for round the playhead, and how many may be held before the oldest go
interface Shot { p: number; scale: number; layers: [number, number][] }
interface Reel { shots: Shot[]; held: Map<number, ImageBitmap>; look: (p: number, room: number) => void; heads: (p: number) => Book["heads"]["lit"]; ready: (p: number) => Shot | undefined; spot: (n: number) => [number, number]; close: () => void }

const nearest = (shots: Shot[], p: number, ok: (s: Shot) => boolean) => shots.reduce<Shot | undefined>((a, b) => (ok(b) && (!a || Math.abs(b.p - p) < Math.abs(a.p - p)) ? b : a), undefined);

/** Opens the film of one time of day. `news` is called when there is more of it to show, `failed` if there never will be. */
function open(theme: Theme, still: boolean, news: () => void, failed: () => void): Reel {
  let live = true, book: Book | undefined, arrived = 0, tell: (ask: Ask) => void = () => {}, worker: Worker | undefined, wanted = new Set<number>(), last = 0, way = 1, plan = "";
  const held = new Map<number, ImageBitmap>(), shots: Shot[] = [];
  const weight = (n: number) => book!.pictures[n][2] * book!.pictures[n][3] * 4;

  const hear = (m: Answer) => {
    if ("bitmap" in m) {
      if (live && wanted.has(m.picture) && !held.has(m.picture)) held.set(m.picture, m.bitmap);
      else return m.bitmap.close();
    }
    if (!live) return;
    if ("arrived" in m) arrived = Math.max(arrived, m.arrived);
    if ("failed" in m) { if (worker) here(); else failed(); return; }
    news();
  };
  const start = () => {
    const { files, pictures, first } = book!, type = kind(), at = (n: 0 | 1) => new URL(`/film/${files[type][n]}`, location.href).href;
    tell({ files: still ? [at(0)] : [at(0), at(1)], type: `image/${type}`, sizes: pictures.map((p) => p[type === "webp" ? 4 : 5]), first });
  };
  /** The worker could not do it: the same work on the page's own thread. */
  const here = () => { worker?.terminate(); worker = undefined; arrived = 0; plan = ""; tell = reel((m) => hear(m)); start(); };

  BOOKS[theme]().then((m) => {
    if (!live) return;
    book = m.default as Book;
    for (const [p, plane, ...layers] of book.frames) shots.push({ p, scale: book.planes[plane][0], layers: layers.map((l) => (typeof l === "number" ? [l, 1] : l)) });
    try {
      const w = (worker = new Worker(new URL("./filmWorker.ts", import.meta.url)));
      w.onmessage = (e: MessageEvent<Answer>) => hear(e.data);
      w.onerror = () => { if (live && worker === w) here(); };
      tell = (ask) => w.postMessage(ask);
      start();
    } catch { here(); }
  }).catch(() => { if (live) failed(); });

  return {
    shots, held,
    /** Asks for the pictures round the playhead: every frame near it, one in two and one in four further off, more of them ahead than behind. `room` is how much may be open; the nearest frame always is. */
    look(p, room) {
      if (!arrived) return;
      if (p !== last) way = p < last ? -1 : 1; // asked again at the same place it is still going the same way
      const there = (s: Shot) => s.layers.every(([n]) => n < arrived), middle = shots.indexOf(nearest(shots, p, there)!);
      last = p;
      // a picture that arrives, or a step too small to reach another frame, changes nothing about what is wanted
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
      if (room && arrived === book!.pictures.length) for (const { calm, speak, blink, restBlink } of Object.values(book!.heads)) for (const n of [...calm, ...speak, blink, restBlink]) if (n !== null) wanted.add(n);
      let heavy = [...held.keys()].reduce((a, n) => a + weight(n), 0);
      for (const [n, bitmap] of held) if (heavy > (room && KEPT) && !wanted.has(n)) { heavy -= weight(n); bitmap.close(); held.delete(n); }
      tell({ want: [...wanted].filter((n) => !held.has(n)) });
    },
    ready: (p) => nearest(shots, p, (s) => s.layers.every(([n]) => held.has(n))),
    heads: (p) => book!.heads[p < STRETCHES.down[0] ? "lit" : "seat"],
    spot: (n) => [book!.pictures[n][0], book!.pictures[n][1]],
    close() { live = false; worker?.terminate(); tell({ want: [] }); for (const bitmap of held.values()) bitmap.close(); held.clear(); },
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

export interface FilmProps {
  /** Scroll progress, 0 to 1. Read when drawing, never copied into state. */
  progress: { current: number };
  /** Filled in with a function that asks for one more frame. */
  wake?: { current: () => void };
  /** Where the laptop's screen must land at the end, in px inside the view. */
  screenRect?: { current: Landing | null };
  /** One frame, for visitors who want no motion. */
  still?: boolean;
  onDrawn?: () => void;
  /** The film is not coming: the poster is wanted again. */
  onLost?: () => void;
}

export default function Film({ progress, wake, screenRect, still = false, onDrawn, onLost }: FilmProps) {
  const theme = useTheme();
  const canvas = useRef<HTMLCanvasElement>(null), show = useRef<(theme: Theme) => void>(() => {});

  useEffect(() => {
    const el = canvas.current, ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    let now: Reel | undefined, next: Reel | undefined, asked = false, near = true, drawn = false, dpr = 1, was = "", idle: ReturnType<typeof setTimeout> | undefined;
    let screen: Screen = { width: 0, height: 0, box: { x: 0, y: 0, w: 0, h: 0 }, land: null, phone: true };

    const draw = () => {
      asked = false;
      const p = progress.current;
      if (next?.ready(p)) { now?.close(); now = next; next = undefined; was = ""; } // another time of day: the old film stays until the new one has something to show
      (next ?? now)?.look(p, still || !near ? 0 : WINDOW);
      const shot = now?.ready(p);
      if (!now || !shot || !screen.width) return;
      const { k, left, top } = lay(p, shot.p, { ...screen, land: screenRect?.current ?? null }), z = (k / shot.scale) * dpr;
      const { head, again } = still ? { head: null, again: 0 } : face(now, shot.p), over = head !== null && now.held.has(head) ? head : null, is = [shot.p, z, left, top, over].join();
      clearTimeout(idle);
      if (again && near && p < 0.985) idle = setTimeout(ask, again);
      if (is === was) return;
      was = is;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, el.width, el.height);
      ctx.setTransform(z, 0, 0, z, left * dpr, top * dpr);
      ctx.imageSmoothingQuality = z < 0.6 ? "medium" : "low"; // the whole model is shown much smaller than it was shot
      for (const [n, solid] of over === null ? shot.layers : [...shot.layers, [over, 1] as const]) { ctx.globalAlpha = solid; ctx.drawImage(now.held.get(n)!, ...now.spot(n)); }
      if (!drawn) { drawn = true; requestAnimationFrame(() => onDrawn?.()); settled(); }
    };
    // drawn as soon as whoever asks has finished: Hero.tsx asks first and then says how far the scroll is
    const ask = () => { if (!asked) { asked = true; queueMicrotask(draw); } };
    const again = () => { was = ""; ask(); };
    const measure = () => {
      const width = el.clientWidth, height = el.clientHeight, poster = el.closest(".cs-view")?.querySelector<HTMLElement>(".cs-poster");
      dpr = Math.min(devicePixelRatio, 2);
      el.width = Math.round(width * dpr);
      el.height = Math.round(height * dpr);
      screen = { ...screen, width, height, box: poster ? { x: poster.offsetLeft, y: poster.offsetTop, w: poster.offsetWidth, h: poster.offsetHeight } : { x: 16, y: 16, w: width - 32, h: height - 32 } };
      was = "";
      draw(); // at once: a canvas that has changed size is empty
    };
    const failed = () => { settled(); next?.close(); next = undefined; now?.close(); now = undefined; el.width = el.width; drawn = false; onLost?.(); };
    show.current = (theme) => {
      if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return settled();
      next?.close();
      next = open(theme, still, ask, failed);
    };

    if (wake) wake.current = ask;
    const size = new ResizeObserver(measure), sight = new IntersectionObserver(([e]) => { near = e.isIntersecting; ask(); }, { rootMargin: "100% 0px" }); // far from the screen it holds one frame only
    size.observe(el);
    sight.observe(el);
    el.addEventListener("contextrestored", again);
    document.addEventListener("visibilitychange", again); // a phone may empty the canvas of a page it has put away
    return () => {
      clearTimeout(idle);
      size.disconnect(); sight.disconnect(); el.removeEventListener("contextrestored", again); document.removeEventListener("visibilitychange", again);
      if (wake) wake.current = () => {};
      now?.close(); next?.close(); now = next = undefined;
      show.current = () => {};
    };
  }, [progress, wake, screenRect, still, onDrawn, onLost]);
  useEffect(() => { show.current(theme); }, [theme]);

  return <canvas ref={canvas} className="cs-film" aria-hidden />;
}
