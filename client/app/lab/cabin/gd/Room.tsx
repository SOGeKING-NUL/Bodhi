"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { DISCUSSION_SCRIPT, discussionScript, firstOf, MODERATOR_NAME, type DiscussionSetup } from "../_data";
import { AppShell, Button, ButtonLink, Caption, HoldKey, LevelDots, PEOPLE, TableScene, Timer, type PegId, type TableSpeaker } from "../_ui";
import { Overlays, useOverlay, type Overlay } from "../session/Overlays";
import { SelfView } from "../session/SelfView";
import { useClock, useLevel, type Media } from "../session/useMedia";
import "./gd.css";

const REPORT = "/lab/cabin/report/gd?state=writing";
const nameOf = (who: PegId) => (who === "moderator" ? MODERATOR_NAME : PEOPLE[who].name);

/** The next turn that belongs to someone else, or -1 at the end. */
const nextOther = (at: number) => DISCUSSION_SCRIPT.findIndex((t, i) => i > at && t.who !== "you");
/** After the opening, and wherever Nikhil would come in, the floor is open. */
const opensAfter = (at: number) => at === 0 || DISCUSSION_SCRIPT[at + 1]?.who === "you";
const sumUp = (at: number) => opensAfter(at) && DISCUSSION_SCRIPT[at].phase === "summary";

export type Phase = "seating" | "speaking" | "open" | "called" | "ended";
/** `at` is the turn being spoken, or the last one that was. */
export interface RoomStart { at: number; phase: Phase; /** Seconds so far. */ spent: number; you?: boolean; overlay?: Overlay; /** Stay in this moment, so it can be looked at. */ hold?: boolean }
export const LIVE: RoomStart = { at: 0, phase: "seating", spent: 0 };

function Hearing({ media }: { media: Media }) {
  return <LevelDots level={useLevel(media.analyser, true)} />;
}

export function Room({ media, start, setup }: { media: Media; start: RoomStart; setup: DiscussionSetup }) {
  const { peers, topic, minutes } = setup;
  const seats: PegId[] = ["moderator", ...peers];
  const call = `${firstOf(setup.name)}, we haven't heard from you yet. What do you think?`;
  const script = useMemo(() => discussionScript(setup), [setup]);
  const [{ at, phase, hold }, setMoment] = useState(start);
  const [seated, setSeated] = useState(0);
  const [you, setYou] = useState(start.you ?? false); // you are holding the key
  const [heard, setHeard] = useState(false); // you have spoken, or been asked to
  const [overlay, setOverlay] = useOverlay(start.overlay ?? null);
  const since = useRef(0);

  const live = phase !== "seating" && phase !== "ended";
  const elapsed = useClock(live && !overlay, 0);
  // It counts up, because a clock running out makes people rush. The script is shorter than the clock, so the last minute arrives with the summary.
  const full = minutes * 60;
  const spent = phase === "ended" ? full : Math.min(full, Math.max(start.spent + elapsed, script[at].phase === "summary" ? full - 48 : 0));

  // The key works from the first moment, so nothing else may be holding the focus.
  useEffect(() => { (document.activeElement as HTMLElement | null)?.blur(); }, []);

  const go = (to: number, next: Phase) => setMoment({ at: to, phase: next, spent: 0 });
  const pass = () => { const n = nextOther(at); if (n < 0) go(at, "ended"); else go(n, "speaking"); };
  const step = () => {
    if (phase === "seating") { if (seated < seats.length) setSeated(seated + 1); else go(0, "speaking"); }
    else if (phase === "called") go(at, "open");
    else if (phase === "open" && at > 0 && !heard && !sumUp(at)) { setHeard(true); go(at, "called"); }
    else if (phase === "speaking" && opensAfter(at)) go(at, "open");
    else pass();
  };

  const next = useRef(step);
  useEffect(() => { next.current = step; });
  const wait = you || hold || overlay || phase === "ended";
  useEffect(() => {
    if (wait) return;
    const say = (text: string) => text.split(" ").length * 210 + 1100;
    const ms = phase === "seating" ? 650 : phase === "called" ? say(call) : phase === "speaking" ? say(script[at].text) : at === 0 ? 4500 : 9000;
    const t = setTimeout(() => next.current(), ms);
    return () => clearTimeout(t);
  }, [at, call, phase, script, seated, wait]);

  const onHold = (down: boolean) => {
    if (down) { if (!live || overlay) return; since.current = performance.now(); setYou(true); return; }
    if (!you) return;
    setYou(false);
    if (performance.now() - since.current < 400) return; // a tap is not a turn
    setHeard(true);
    pass();
  };

  const turn = script[at];
  const talking: PegId | null = phase === "called" ? "moderator" : phase === "speaking" && turn.who !== "you" ? turn.who : null;
  const speaker: TableSpeaker = you ? "you" : overlay ? null : talking;
  const asked = phase === "open" && !overlay && sumUp(at); // the lamp waits on your chair
  const [line, under] =
    phase === "seating" ? ["Everyone is taking their seats."]
    : at === 0 ? ["The floor is open. Anyone can start."]
    : sumUp(at) ? ["Time to sum up.", "Say what the room agreed on, and where it differed."]
    : ["The floor is open.", "Come in now, or let someone else go first."];

  return (
    <AppShell
      left={
        <div className="g-where">
          <Timer seconds={spent} label="Time so far" />
          <span className="c-small c-muted">of {minutes} min</span>
        </div>
      }
      right={phase === "ended" ? <span /> : (
        <>
          {media.cam === "on" && <SelfView stream={media.video} className="g-self" />}
          <Button kind="danger" size="sm" onClick={() => setOverlay("ending")}>Leave</Button>
        </>
      )}
    >
      <div className="c-stage g-room">
        <h1 className="c-heading g-topic">{topic}</h1>
        <div className="g-table"><TableScene peers={peers} speaking={speaker} youLit={asked} present={phase === "seating" ? seats.slice(0, seated) : undefined} /></div>
        {phase === "ended" ? (
          <div className="g-end">
            <h2 className="c-title">That was the discussion.</h2>
            <p className="c-lead">Your report usually takes under a minute. It will also be on your home page.</p>
            <ButtonLink href={REPORT} size="lg">See my report</ButtonLink>
          </div>
        ) : (
          <>
            <div className="g-words">
              {you ? (
                <div className="g-line" role="status">
                  <p>Listening to you</p>
                  <Hearing media={media} />
                  {talking && <p className="g-under">You cut in on {nameOf(talking)}.</p>}
                </div>
              ) : talking ? (
                <Caption speaker={nameOf(talking)} text={phase === "called" ? call : turn.text} pace={185} />
              ) : (
                <div className="g-line" role="status"><p>{line}</p>{under && <p className="g-under">{under}</p>}</div>
              )}
            </div>
            <div className="g-key"><HoldKey holding={you} onHold={onHold} disabled={!live} /></div>
          </>
        )}
      </div>
      <Overlays show={overlay} ending={{ title: "Leave the discussion?", stay: "Stay", hold: "Hold to leave and see my report", report: REPORT }}
        onChange={(to) => {
          setOverlay(to);
          // Closing a dialog hands the focus back to "Leave"; the space bar has to go to the key again.
          if (!to) requestAnimationFrame(() => (document.activeElement as HTMLElement | null)?.blur());
        }} />
    </AppShell>
  );
}
