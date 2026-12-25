"use client";

import { useEffect, useRef, useState } from "react";
import { DeskLamp, INTERVIEWERS, PEERS, PEOPLE, Peg } from "../_ui";

const CHAPTERS = [
  ["colour", "Colour"], ["type", "Type"], ["shape", "Shape"], ["people", "People"], ["rooms", "Rooms"], ["press", "Press"], ["fill", "Fill in"],
  ["speak", "Speak"], ["wait", "Wait"], ["paperwork", "Paperwork"], ["patterns", "Ten patterns"], ["together", "Together"],
] as const;

export function Cover() {
  return (
    <div className="pk-cover">
      <div className="c-stage">
        <h1 className="c-display">Everything in the cabin</h1>
        <p className="c-lead">Kajal to press and marigold to look at, one corner, eleven people, three times of day, and the paper you are marked on. It all works: press it, hold it, drag it.</p>
        <div className="pk-lineup">
          {[...INTERVIEWERS, "moderator" as const, ...PEERS].map((id) => <span key={id} className="c-hops"><Peg who={id} size={120} label={PEOPLE[id].name} /></span>)}
          <DeskLamp level={1} width={236} />
        </div>
      </div>
      <div className="pk-desk" />
    </div>
  );
}

/** Stays at the top of the window and marks the chapter you are in, with one line that travels. */
export function Jump() {
  const [at, setAt] = useState("");
  const bar = useRef<HTMLUListElement>(null), mark = useRef<HTMLLIElement>(null);
  useEffect(() => {
    // A chapter is current while it crosses a line a third of the way down.
    const watch = new IntersectionObserver((all) => { for (const e of all) if (e.isIntersecting) setAt(e.target.id); }, { rootMargin: "-33% 0px -66% 0px" });
    for (const [id] of CHAPTERS) { const el = document.getElementById(id); if (el) watch.observe(el); }
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    const on = bar.current?.querySelector<HTMLElement>("[aria-current]"), row = bar.current;
    if (!on || !row || !mark.current) return;
    mark.current.style.transform = `translateX(${on.offsetLeft + 12}px) scaleX(${(on.offsetWidth - 24) / 100})`;
    row.scrollTo({ left: on.offsetLeft - (row.clientWidth - on.clientWidth) / 2, behavior: "smooth" });
  }, [at]);
  return (
    <nav className="pk-jump" aria-label="Chapters">
      <ul ref={bar} className="c-stage">
        {CHAPTERS.map(([id, name]) => <li key={id}><a href={`#${id}`} aria-current={at === id ? "true" : undefined}>{name}</a></li>)}
        <li ref={mark} className="pk-jump-mark" style={{ transform: "scaleX(0)" }} aria-hidden />
      </ul>
    </nav>
  );
}
