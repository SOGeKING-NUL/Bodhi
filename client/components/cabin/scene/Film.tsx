"use client";

import { useEffect, useRef } from "react";
import { useTheme, type Theme } from "../theme/useTheme";
import type { Landing } from "./aim";
import { settled } from "./calm";
import { player, type Heard, type Say, type Source } from "./filmPlayer";
import { reel, type Answer, type Ask } from "./filmReel";
import { FILES, FOLDER } from "./Plate";
import "./film.css";

/* The opening scene on a phone: a film of the 3D set, played by the scroll. It takes the place of Stage.tsx, and nothing of three.js is loaded.
   scripts/film/shoot.mjs makes it, filmPlayer.ts plays it. If the film does not arrive, the poster stays.
   On a slow phone React reaches the scene seconds after the page is painted. The film's first picture is up long before that (Plate.tsx, which also asks for the film's
   list), and the worker is started as soon as this file is loaded; so the canvas has only to take over a picture that is there already. */

const kind = () => ("userAgentData" in navigator ? "avif" : "webp");
const address = (theme: Theme) => FOLDER + FILES[theme][kind()][0];
const film = (list: string) => ({ list, type: `image/${kind()}`, folder: new URL(FOLDER, location.href).href });
async function fetched(url: string) {
  const first = window.__list;
  if (first?.[0] === url) { delete window.__list; return first[1]; }
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(String(answer.status));
  return answer.text();
}

const hire = () => new Worker(new URL("./filmWorker.ts", import.meta.url));
/** Can the worker draw? Only Chromium, where this was tried; it is also what the slow phones run. */
const able = () => "userAgentData" in navigator && "transferControlToOffscreen" in HTMLCanvasElement.prototype;
const saving = () => !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
/** The worker started ahead, which film it has been given, and whether it has broken since. The first scene on the page takes it. */
let ahead: { worker: Worker; has: string; broken?: true } | undefined;
if (typeof window !== "undefined" && window.__list && able()) {
  try {
    const [has, list] = window.__list, mine = (ahead = { worker: hire(), has } as NonNullable<typeof ahead>);
    mine.worker.onerror = () => { mine.broken = true; };
    void list.catch(() => "").then((data) => mine.worker.postMessage({ say: { film: film(data), still: matchMedia("(prefers-reduced-motion: reduce)").matches } satisfies Say })); // an empty film is a lost one
  } catch { /* no workers here: Film finds that out for itself */ }
}

/** The pictures opened in a worker, for a player on the page. What the worker cannot do is done on the page as well. */
const pictures: Source = (hear) => {
  let worker: Worker | undefined, asked: Ask[] = [], here: ReturnType<typeof reel> | undefined;
  const instead = () => { if (here) return; worker?.terminate(); worker = undefined; here = reel(hear); asked.forEach(here); };
  try {
    worker = hire();
    worker.onmessage = ({ data }: MessageEvent<Answer>) => ("failed" in data ? instead() : hear(data));
    worker.onerror = instead;
  } catch { instead(); }
  return {
    ask(ask) {
      asked = "want" in ask ? [asked[0], ask] : [ask]; // the film, and the last list of pictures
      if (here) here(ask); else worker?.postMessage({ ask });
    },
    close: () => worker?.terminate(),
  };
};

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
  const room = useRef<HTMLDivElement>(null), show = useRef<(theme: Theme) => void>(() => {});

  useEffect(() => {
    const box = room.current;
    if (!box) return;
    if (saving()) return settled();
    let el: HTMLCanvasElement, say: (s: Say) => void = () => {}, stop = () => {}, has = "", wanted: Theme | undefined, asked = false, seen = true, live = true;

    const heard = (what: Heard) => {
      if (!live) return;
      if (what === "drawn") requestAnimationFrame(() => onDrawn?.());
      else onLost?.();
      settled();
    };
    const where = (): Say => ({ p: progress.current, land: screenRect?.current ?? null });
    const size = (): Say["size"] => {
      const width = el.clientWidth, height = el.clientHeight, poster = el.closest(".cs-view")?.querySelector(".cs-poster")?.getBoundingClientRect(), here = el.getBoundingClientRect(); // (to the fraction of a pixel, as the first picture is laid)
      return { width, height, dpr: Math.min(devicePixelRatio, 2), box: poster ? { x: poster.left - here.left, y: poster.top - here.top, w: poster.width, h: poster.height } : { x: 16, y: 16, w: width - 32, h: height - 32 } };
    };
    const near = () => seen && !document.hidden;
    const bring = async (theme: Theme) => {
      wanted = theme;
      const url = address(theme), to = say;
      if (url === has) return;
      has = url;
      try { const list = await fetched(url); if (live && has === url && say === to) say({ film: film(list) }); }
      catch { if (live && has === url && say === to) { has = ""; heard("lost"); } }
    };
    /** Puts up a canvas and somebody to draw on it: the worker, or this thread. A canvas can be handed over once only, so whoever comes next gets a new one. */
    const start = (there: boolean) => {
      stop();
      el = document.createElement("canvas");
      el.className = "cs-film";
      box.replaceChildren(el);
      has = "";
      const mine = there && !ahead?.broken ? ahead : undefined;
      let worker: Worker | undefined;
      if (there) { ahead = undefined; try { worker = mine?.worker ?? hire(); } catch { /* no workers here */ } }
      if (worker) {
        const w = worker;
        has = mine?.has ?? "";
        w.onmessage = (e: MessageEvent<Heard>) => heard(e.data);
        w.onerror = () => { if (live) { start(false); if (wanted) void bring(wanted); } };
        say = (s) => w.postMessage({ say: s }, s.canvas ? [s.canvas as OffscreenCanvas] : []);
        stop = () => w.terminate();
      } else {
        const here = player(pictures, heard);
        say = here.say;
        stop = here.close;
      }
      say({ canvas: worker ? el.transferControlToOffscreen() : el, size: size(), still, near: near(), ...where() });
    };
    start(able());

    // asked as soon as whoever asks has finished: Hero.tsx asks first and then says how far the scroll is
    const ask = () => { if (!asked) { asked = true; queueMicrotask(() => { asked = false; say(where()); }); } };
    const look = () => say({ near: near(), again: true });
    show.current = (theme) => void bring(theme);
    if (wake) wake.current = ask;
    const shape = new ResizeObserver(() => say({ size: size(), ...where() })), sight = new IntersectionObserver(([e]) => { seen = e.isIntersecting; look(); }, { rootMargin: "100% 0px" });
    shape.observe(box.parentElement!);
    sight.observe(box.parentElement!);
    document.addEventListener("visibilitychange", look); // a phone may empty the canvas of a page it has put away
    return () => {
      live = false;
      shape.disconnect(); sight.disconnect(); document.removeEventListener("visibilitychange", look);
      if (wake) wake.current = () => {};
      show.current = () => {};
      stop();
      box.replaceChildren();
    };
  }, [progress, wake, screenRect, still, onDrawn, onLost]);
  useEffect(() => { show.current(theme); }, [theme]);

  return <div ref={room} aria-hidden />;
}
