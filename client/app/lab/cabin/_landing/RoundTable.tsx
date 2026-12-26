"use client";

import { useEffect, useRef, useState } from "react";
import { DISCUSSION_SETUP } from "../_data";
import { TURN, useCalm } from "../_scene/calm";
import { Caption, HoldKey, PEOPLE, TableScene, useNear, type PegId } from "../_ui";

const PACE = 150; // ms a word, the Caption's own pace
/* The opening lines of the scripted discussion in _data.ts, one sentence each. */
const TURNS: { who: PegId; text: string }[] = [
  { who: "moderator", text: "The floor is open. Anyone can start." },
  { who: "aarav", text: "I'll start. I think the fear is real." },
  { who: "meera", text: "I see it differently. Companies still need people who understand the system." },
  { who: "kabir", text: "But fewer people can now do that same work." },
  { who: "aarav", text: "Exactly, and the service companies hire in bulk." },
  { who: "meera", text: "And the entry bar moves." },
  { who: "kabir", text: "Then colleges have a problem." },
  { who: "moderator", text: "Time to sum up." },
];

/** Section 3: the round table, with a hold key that works. Holding it cuts the speaker off, as in the room. */
export function RoundTable() {
  const root = useRef<HTMLElement>(null);
  const inReach = useNear(root), calm = useCalm(TURN.fetch), close = inReach || calm; // near enough to draw the table, whose pictures cannot load lazily, or time to spare; until then its place is kept
  const [turn, setTurn] = useState(0);
  const [holding, setHolding] = useState(false);
  const [running, setRunning] = useState(false); // on screen, and motion is welcome
  const [near, setNear] = useState(false); // the mouse or the focus is here, so the space bar is ours

  useEffect(() => {
    const el = root.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const watch = new IntersectionObserver(([e]) => setRunning(e.isIntersecting), { threshold: 0.35 });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (!running || holding) return;
    const wait = TURNS[turn].text.split(" ").length * PACE + 1700;
    const next = setTimeout(() => setTurn((n) => (n + 1) % TURNS.length), wait);
    return () => clearTimeout(next);
  }, [running, holding, turn]);

  const hold = (down: boolean) => {
    if (down === holding) return;
    setHolding(down);
    if (!down) setTurn((n) => (n + 1) % TURNS.length); // someone else picks it up when you let go
  };
  const leave = () => { setNear(false); hold(false); };

  const now = TURNS[turn];
  return (
    <section ref={root} className="cl-table" aria-labelledby="cl-table" data-still={running ? undefined : ""}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") setNear(true); }} onPointerLeave={leave} onFocus={() => setNear(true)} onBlur={leave}>
      <div className="c-stage cl-table-grid">
        <div className="cl-table-words">
          <h2 id="cl-table" className="c-title">Or pull up a chair at the round table.</h2>
          <p className="c-lead">A group discussion, the way placements run it. Three other candidates, one topic, a moderator. 5, 8 or 12 minutes.</p>
        </div>
        <div className="cl-table-scene">
          <h3 className="c-heading"><span className="c-sr">The topic: </span>{DISCUSSION_SETUP.topic}</h3>
          {close ? <TableScene peers={DISCUSSION_SETUP.peers} speaking={holding ? "you" : now.who} /> : <div className="c-scene cl-table-place" />}
          {/* A looping demo, so it stays out of the screen reader's way; the key announces itself. */}
          <div className="cl-table-said" aria-hidden>
            {holding ? <Caption text="Listening to you" /> : <Caption speaker={PEOPLE[now.who].first} text={now.text} pace={PACE} />}
          </div>
        </div>
        <div className="cl-table-key">
          <p>Hold <span className="c-fine">the space bar</span><span className="c-coarse">the button</span> to speak and let go when you are done. Holding it while someone else is talking cuts them off, so choose your moment.</p>
          <HoldKey holding={holding} onHold={hold} spaceBar={near} />
        </div>
      </div>
    </section>
  );
}
