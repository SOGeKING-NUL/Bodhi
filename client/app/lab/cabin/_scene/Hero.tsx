"use client";

import dynamic from "next/dynamic";
import { Play, Square } from "lucide-react";
import { Component, useCallback, useEffect, useRef, useState, useSyncExternalStore, type FocusEvent, type ReactNode } from "react";
import { useSample } from "@/components/VoiceSample";
import { Button, ButtonLink, Caption, Magnetic, PicturesReady } from "../_ui";
import { Mock } from "./Mock";
import { Poster } from "./Poster";
import { seg, shown, WORDS, type WordId } from "./timeline";
import "./scene.css";

/* The 3D stage is the page's largest download. It is rendered on the server too, where it draws nothing: that is what puts its files in the page
   the server sends, so the browser fetches them with the page's first scripts instead of waiting until React reaches the scene. */
const Stage = dynamic(() => import("./Stage"));

/** WebGL can be missing or fail to start. Then the poster simply stays. */
class Quiet extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}

function useMedia(query: string) {
  return useSyncExternalStore(
    (changed) => { const m = matchMedia(query); m.addEventListener("change", changed); return () => m.removeEventListener("change", changed); },
    () => matchMedia(query).matches,
    () => false,
  );
}

function Intro({ on, start }: { on?: boolean; start: string }) {
  return (
    <div className="cs-col" data-w="intro" data-on={on ? "" : undefined}>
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

function Words({ id, on, title, text }: { id?: WordId; on?: boolean; title: string; text: string }) {
  return (
    <div className={id && "cs-col"} data-w={id} data-on={on ? "" : undefined}>
      <h2 className="c-title">{title}</h2>
      <p className="c-lead">{text}</p>
    </div>
  );
}

/** What Priya says, as a card. With `sample` it carries the control that plays her recorded voice. */
function Said({ id, on = true, text, aside, sample }: { id?: WordId; on?: boolean; text: string; aside: ReactNode; sample?: boolean }) {
  const { playing, toggle } = useSample();
  return (
    <div className="cs-said" data-w={id} data-on={on ? "" : undefined}>
      {/* a new key when it comes on stage, so the words arrive one by one again */}
      <Caption key={String(on)} size="md" speaker="Priya" text={text} />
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
function Pinned({ phone, start }: { phone: boolean; start: string }) {
  const section = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), view = useRef<HTMLDivElement>(null), mock = useRef<HTMLDivElement>(null);
  const progress = useRef(0), wake = useRef(() => {});
  const screenRect = useRef<{ cx: number; cy: number; w: number } | null>(null);
  const [on, setOn] = useState("intro");
  const [drawn, setDrawn] = useState(false);
  const handOver = useCallback(() => setDrawn(true), []); // always the same function, so the stage is not drawn again when the words change
  /* A phone short of memory can take the graphics context away. The poster comes back at once, and when the browser gives the context back the stage is started afresh. */
  const [life, setLife] = useState(0);
  const lost = useCallback(() => setDrawn(false), []), restored = useCallback(() => setLife((n) => n + 1), []);
  const [pics, setPics] = useState(false); // the pictures in the editor panel wait until the scroll nears it
  const is = (id: WordId) => on.split(" ").includes(id);

  useEffect(() => {
    const el = section.current, st = stage.current;
    if (!el || !st) return;
    const blocks = [...st.querySelectorAll<HTMLElement>("[data-w]")];
    let target = 0, frame = 0, last = 0, lit = "intro", first = true;

    /* A style is written only when its value has changed: for most of the scroll most blocks are simply off stage, and every write is a restyle. */
    const written = new Map<string, string>();
    const write = (el: HTMLElement, key: string, name: string, value: string) => {
      if (written.get(key) === value) return;
      written.set(key, value);
      el.style.setProperty(name, value);
    };
    const paint = (p: number) => {
      // once the picture has given way to the editor there is nothing left to draw: only the step across that line wakes the scene
      if (p < 0.985 || progress.current < 0.985) wake.current();
      progress.current = p;
      const now = new Set<string>();
      blocks.forEach((block, i) => {
        const id = block.dataset.w as WordId, k = shown(p, id);
        write(block, "k" + i, "--k", k.toFixed(3));
        write(block, "d" + i, "--d", p < (WORDS[id][0] + WORDS[id][1]) / 2 ? "1" : "-1");
        if (k > 0.5) now.add(id);
      });
      // the picture gives way to the real editor
      if (view.current) write(view.current, "view", "opacity", (1 - seg(p, 0.93, 0.985)).toFixed(3));
      const next = [...now].join(" ");
      if (next !== lit) setOn((lit = next));
    };
    const tick = (time: number) => {
      const dt = Math.min(0.05, (time - last) / 1000);
      last = time;
      // smoothed towards the scroll position, so a wheel notch does not jerk the camera
      const p = progress.current + (target - progress.current) * (1 - Math.exp(-dt / 0.1));
      const there = Math.abs(target - p) < 0.0004;
      paint(there ? target : p);
      frame = there ? 0 : requestAnimationFrame(tick);
    };
    /* Where the section starts and how far the stage travels while pinned (it is as tall as the largest screen, and that, not the window, is the distance).
       Measured when the page is laid out or resized, not on every scroll event: asking the page for a box in the middle of a scroll makes it lay itself out first. */
    let top = 0, travel = 1, near = false;
    const read = () => {
      target = Math.min(1, Math.max(0, (scrollY - top) / travel));
      if (!near && target > 0.6) { near = true; setPics(true); }
      if (first) { first = false; paint(target); }
      else if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
    };
    const measure = () => {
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
    return () => { removeEventListener("scroll", read); removeEventListener("resize", measure); removeEventListener("load", measure); cancelAnimationFrame(frame); };
  }, []);

  /* Words that are off stage stay in the page for screen readers and the keyboard. Focus one and the scene scrolls to it. */
  const reveal = (e: FocusEvent) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>("[data-w]")?.dataset.w as WordId | undefined;
    const el = section.current;
    if (!id || !el || is(id)) return;
    const at = id === "intro" ? 0 : (WORDS[id][0] + Math.min(1, WORDS[id][1])) / 2;
    scrollTo({ top: el.getBoundingClientRect().top + scrollY + at * (el.offsetHeight - (stage.current?.offsetHeight ?? innerHeight)) });
  };

  return (
    <section ref={section} className="cs-scene cs-pin" aria-label="The cabin">
      <div ref={stage} className="cs-stage" onFocusCapture={reveal}>
        <div ref={view} className="cs-view">
          <Poster gone={drawn} />
          <Quiet><Stage key={life} progress={progress} wake={wake} screenRect={screenRect} phone={phone} onDrawn={handOver} onLost={lost} onRestored={restored} /></Quiet>
        </div>
        <Intro on={is("intro")} start={start} />
        <Words id="someone" on={is("someone")} {...SOMEONE} />
        <Said id="hi" on={is("hi")} sample {...HI} />
        <Words id="aloud" on={is("aloud")} {...ALOUD} />
        <Said id="editor" on={is("editor")} {...EDITOR} />
        <p className="cs-hint c-plate-type" data-w="intro" data-on={is("intro") ? "" : undefined} aria-hidden>Scroll to watch</p>
        <PicturesReady value={pics}><Mock ref={mock} data-w="mock" data-on={is("mock") ? "" : undefined} /></PicturesReady>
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
  return <div ref={frame} className="cs-frame">{near && <Quiet><Stage progress={progress} still phone={phone} /></Quiet>}</div>;
}

/** Reduced motion: nothing is pinned or scrubbed. The opening picture, then three stills beside their words, then the editor. */
function Stills({ start, phone }: { start: string; phone: boolean }) {
  return (
    <section className="cs-scene" aria-label="The cabin">
      <div className="cs-stage cs-still-stage">
        <div className="cs-view"><Poster /></div>
        <Intro on start={start} />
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

/** `start` is where "Start practising" goes: the lab's home unless the page that shows the scene says otherwise. */
export default function Hero({ start = "/lab/cabin/home" }: { start?: string }) {
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const phone = useMedia("(max-width: 899px)");
  return reduced ? <Stills start={start} phone={phone} /> : <Pinned phone={phone} start={start} />;
}
