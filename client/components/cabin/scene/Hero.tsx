"use client";

import dynamic from "next/dynamic";
import { Play, Square } from "lucide-react";
import { Component, useCallback, useEffect, useRef, useState, useSyncExternalStore, type FocusEvent, type ReactNode } from "react";
import { useSample } from "@/components/VoiceSample";
import { Button, ButtonLink, Caption, Magnetic, PicturesReady } from "../ui";
import { TURN, useCalm, whenCalm } from "./calm";
import { Early } from "./Early";
import Film from "./Film";
import { Mock } from "./Mock";
import { PlateScript } from "./Plate";
import { Poster } from "./Poster";
import { seg, shown, WORDS, type WordId } from "./timeline";
import "./scene.css";

/* The 3D stage is the page's largest download, and only for laptops: phones play a film of it (Film.tsx) and must fetch none of it. So the server does
   not render it. <Early> puts its files in the page the server sends, for wide screens only. */
const Stage = dynamic(() => import("./Stage"), { ssr: false });

/** WebGL can be missing or fail to start. Then the poster simply stays. */
class Quiet extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}

/** Null while it is not known: on the server, and in the render in which the browser takes the server's page over. Nothing heavy may start then. */
/** How tightly the scene follows the scroll, per second: it trails a steady scroll by 2 / STIFF seconds (0.14 s) and is at rest about 0.4 s after the hand is. */
const STIFF = 14;

function useMedia(query: string) {
  return useSyncExternalStore<boolean | null>(
    (changed) => { const m = matchMedia(query); m.addEventListener("change", changed); return () => m.removeEventListener("change", changed); },
    () => matchMedia(query).matches,
    () => null,
  );
}

function Intro({ start }: { start: string }) {
  return (
    <div className="cs-col" data-w="intro" data-up="">
      <h1 className="c-display">Take a seat.</h1>
      <p className="c-lead">Practise interviews and group discussions out loud. Your interviewer is an AI, and she is on her way in.</p>
      <div className="cs-cta">
        <Magnetic><ButtonLink href={start} prefetch={false} size="lg">Start practising</ButtonLink></Magnetic>
        <p className="c-small c-faint">A short round takes about 6 minutes.</p>
      </div>
    </div>
  );
}

const SOMEONE = { title: "Someone to answer to.", text: "Four interviewers, each with a name, a job and a way of asking. The one at the door is Priya Sharma, senior HR partner." };
const ALOUD = { title: "You answer out loud.", text: "She listens, then asks about what you actually said." };
const HI = { text: "Hi, I'm Priya. Tell me about yourself.", aside: <>English, Hinglish or <span className="c-hindi" lang="hi">हिन्दी</span>.</> };
const EDITOR = { text: "Open your editor. Talk me through it as you type.", aside: "A full interview for a coding role has a live coding round." };

function Words({ id, title, text }: { id?: WordId; title: string; text: string }) {
  return (
    <div className={id && "cs-col"} data-w={id}>
      <h2 className="c-title">{title}</h2>
      <p className="c-lead">{text}</p>
    </div>
  );
}

/** What Priya says, as a card. With `sample` it carries the control that plays her recorded voice. The words arrive one by one each time it comes on stage (scene.css). */
function Said({ id, text, aside, sample }: { id?: WordId; text: string; aside: ReactNode; sample?: boolean }) {
  const { playing, toggle } = useSample();
  return (
    <div className="cs-said" data-w={id}>
      <Caption size="md" speaker="Priya" text={text} />
      <div className="cs-said-foot">
        {sample && (
          <Button kind="secondary" size="sm" aria-pressed={playing === "priya"} onClick={() => toggle("priya", "en")}>
            {playing === "priya" ? <Square size={12} aria-hidden /> : <Play size={12} aria-hidden />}
            {playing === "priya" ? "Stop" : "Hear her voice"}
          </Button>
        )}
        <p className="c-small c-faint">{aside}</p>
      </div>
    </div>
  );
}

/** The scroll-driven scene: a tall section, a sticky stage, and everything on it a function of how far you have scrolled. */
function Pinned({ phone, start }: { phone: boolean | null; start: string }) {
  const section = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), view = useRef<HTMLDivElement>(null), mock = useRef<HTMLDivElement>(null);
  const progress = useRef(0), wake = useRef(() => {});
  const screenRect = useRef<{ cx: number; cy: number; w: number } | null>(null);
  const [drawn, setDrawn] = useState(false), [shape, setShape] = useState(phone);
  if (shape !== phone) { setShape(phone); setDrawn(false); } // from the film to the 3D stage or back: the poster stands in until the other has drawn
  const handOver = useCallback(() => setDrawn(true), []);
  /* A phone short of memory can take the graphics context away. The poster comes back at once, and when the browser gives the context back the stage is started afresh. */
  const [life, setLife] = useState(0);
  const lost = useCallback(() => setDrawn(false), []), restored = useCallback(() => setLife((n) => n + 1), []);
  const [near, setNear] = useState(false), calm = useCalm(TURN.fetch); // the pictures in the editor panel wait for a calm moment, or until the scroll nears it

  useEffect(() => {
    const el = section.current, st = stage.current;
    if (!el || !st) return;
    /* Which words are on stage, and how far in, is written straight onto their boxes. React is left out of it: drawing the hero again, and the browser
       working out the style of all that changed, took longer than a frame on a weak laptop. Only what has changed is written: for most of the scroll most boxes are off stage. */
    const blocks = [...st.querySelectorAll<HTMLElement>("[data-w]")].map((el) => { const id = el.dataset.w as WordId; return { el, id, middle: (WORDS[id][0] + WORDS[id][1]) / 2, k: NaN, d: 0, on: id === "intro" }; });
    let target = 0, frame = 0, last = 0, first = true, seen = NaN, speed = 0, narrow = false;

    const paint = (p: number) => {
      // once the picture has given way to the editor there is nothing left to draw: only the step across that line wakes the scene
      if (p < 0.985 || progress.current < 0.985) wake.current();
      progress.current = p;
      for (const b of blocks) {
        const k = Math.round(shown(p, b.id) * 1000) / 1000, d = p < b.middle ? 1 : -1, on = k > 0;
        if (k !== b.k) b.el.style.setProperty("--cs-k", String((b.k = k)));
        if (d !== b.d) b.el.style.setProperty("--cs-d", String((b.d = d)));
        if (on !== b.on) b.el.toggleAttribute("data-up", (b.on = on));
      }
      // the picture gives way to the real editor
      const left = Math.round((1 - (narrow ? 0.5 : 1) * seg(p, 0.93, 0.985)) * 1000) / 1000;
      if (left !== seen && view.current) view.current.style.opacity = String((seen = left));
    };
    /* A dress rehearsal, in a calm moment. The first time the browser draws a soft shadow, a picture or a see-through layer it builds a program for the graphics
       card, and it lays out and paints each box the first time that is shown: a frame or two each, in the middle of the scroll. So everything that is still to
       come is drawn once now, too faint to change the colour of a single pixel. */
    const rehearse = async () => {
      const waiting = blocks.filter((b) => !b.on);
      for (const { el } of waiting) { el.style.setProperty("--cs-k", "0.0015"); el.style.pointerEvents = "none"; el.toggleAttribute("data-up", true); }
      if (view.current && progress.current < 0.93) view.current.style.opacity = "0.9985";
      await new Promise((next) => setTimeout(next, 300));
      for (const b of waiting) { b.el.style.pointerEvents = ""; b.el.toggleAttribute("data-up", b.on); b.k = NaN; }
      seen = NaN;
      paint(progress.current);
    };
    const unrehearse = whenCalm(TURN.rehearse, rehearse);
    const tick = (time: number) => {
      const dt = Math.min(0.1, (time - last) / 1000); // the spring below is exact for a step of any length, so a slow machine keeps up with the hand down to ten frames a second
      last = time;
      /* Sprung towards the scroll position, and damped so that it only just does not swing: a notch of the wheel changes where the scene is going,
         never its speed at once, so the camera shows no steps, and a fling comes to rest without going past. Worked out exactly for the time
         the frame took, so it is the same at any frame rate. Held to the ends of the scene. */
      const gap = progress.current - target, pull = speed + STIFF * gap, fade = Math.exp(-STIFF * dt);
      const p = Math.min(1, Math.max(0, target + (gap + pull * dt) * fade));
      speed = p <= 0 || p >= 1 ? 0 : (speed - STIFF * pull * dt) * fade;
      const there = Math.abs(target - p) < 0.0004 && Math.abs(speed) < 0.004;
      if (there) speed = 0;
      paint(there ? target : p);
      frame = there ? 0 : requestAnimationFrame(tick);
    };
    /* Where the section starts and how far the stage travels while pinned (it is as tall as the largest screen, and that, not the window, is the distance).
       Measured when the page is laid out or resized, not on every scroll event: asking the page for a box in the middle of a scroll makes it lay itself out first. */
    let top = 0, travel = 1, close = false;
    const read = () => {
      target = Math.min(1, Math.max(0, (scrollY - top) / travel));
      if (!close && target > 0.6) { close = true; setNear(true); }
      if (first) { first = false; paint(target); }
      else if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
    };
    const measure = () => {
      narrow = innerWidth < 900; // there the editor is a card, and the picture stays behind it
      const m = mock.current?.getBoundingClientRect(), v = view.current?.getBoundingClientRect();
      // the laptop screen is flown to exactly where the mock is; it is 16:10, so on a phone it lands on the mock's upper part
      screenRect.current = m && v ? { cx: m.left + m.width / 2 - v.left, cy: m.top + m.width * 0.3125 - v.top, w: m.width } : null;
      top = el.getBoundingClientRect().top + scrollY;
      travel = el.offsetHeight - st.offsetHeight;
      read();
    };
    measure();
    addEventListener("scroll", read, { passive: true });
    addEventListener("resize", measure);
    addEventListener("load", measure); // pictures and fonts that arrive late can move the section
    return () => { unrehearse(); removeEventListener("scroll", read); removeEventListener("resize", measure); removeEventListener("load", measure); cancelAnimationFrame(frame); };
  }, []);

  /* Words that are off stage stay in the page for screen readers and the keyboard. Focus one and the scene scrolls to it. */
  const reveal = (e: FocusEvent) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>("[data-w]")?.dataset.w as WordId | undefined;
    const el = section.current;
    if (!id || !el || shown(progress.current, id) > 0) return;
    const at = id === "intro" ? 0 : (WORDS[id][0] + Math.min(1, WORDS[id][1])) / 2;
    scrollTo({ top: el.getBoundingClientRect().top + scrollY + at * (el.offsetHeight - (stage.current?.offsetHeight ?? innerHeight)) });
  };

  return (
    <section ref={section} className="cs-scene cs-pin" aria-label="The cabin">
      <div ref={stage} className="cs-stage" onFocusCapture={reveal}>
        <div ref={view} className="cs-view">
          <Poster gone={drawn} />
          {phone && <Quiet key="film"><Film progress={progress} wake={wake} screenRect={screenRect} onDrawn={handOver} onLost={lost} /></Quiet>}
          {phone === false && <Quiet key="stage"><Stage key={life} progress={progress} wake={wake} screenRect={screenRect} onDrawn={handOver} onLost={lost} onRestored={restored} /></Quiet>}
        </div>
        <Intro start={start} />
        <Words id="someone" {...SOMEONE} />
        <Said id="hi" sample {...HI} />
        <Words id="aloud" {...ALOUD} />
        <Said id="editor" {...EDITOR} />
        <p className="cs-hint c-plate-type" data-w="intro" data-up="" aria-hidden>Scroll to watch</p>
        <PicturesReady value={near || calm}><Mock ref={mock} data-w="mock" /></PicturesReady>
      </div>
    </section>
  );
}

/** One frame of the scene, drawn once. */
function Still({ p, phone }: { p: number; phone: boolean }) {
  const [progress] = useState(() => ({ current: p }));
  // a canvas is started only when its frame comes near the screen: three at once is a long wait on a phone
  const frame = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const watch = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); watch.disconnect(); } }, { rootMargin: "300px" });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return <div ref={frame} className="cs-frame">{near && <Quiet key={String(phone)}>{phone ? <Film progress={progress} still /> : <Stage progress={progress} still />}</Quiet>}</div>;
}

/** Reduced motion: nothing is pinned or scrubbed. The opening picture, then three stills beside their words, then the editor. */
function Stills({ start, phone }: { start: string; phone: boolean }) {
  return (
    <section className="cs-scene" aria-label="The cabin">
      <div className="cs-stage cs-still-stage">
        <div className="cs-view"><Poster /></div>
        <Intro start={start} />
      </div>
      <div className="c-stage cs-rows">
        <div className="cs-row"><Still p={0.4} phone={phone} /><Words {...SOMEONE} /></div>
        <div className="cs-row"><Still p={0.5} phone={phone} /><Said sample {...HI} /></div>
        <div className="cs-row">
          <Still p={0.76} phone={phone} />
          <div><Words {...ALOUD} /><Said {...EDITOR} /></div>
        </div>
        <Mock />
      </div>
    </section>
  );
}

/** `start` is where "Start practising" goes. */
export default function Hero({ start }: { start: string }) {
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const phone = useMedia("(max-width: 899px)");
  return <><Early />{reduced ? <Stills start={start} phone={!!phone} /> : <Pinned phone={phone} start={start} />}{phone === null && <PlateScript />}</>;
}
