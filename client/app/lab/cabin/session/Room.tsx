"use client";

import { Mic, MicOff } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { CODE, interviewScript, ROUNDS, roundsOf, type InterviewSetup } from "../_data";
import { AppShell, Button, ButtonLink, Caption, DeskScene, LevelDots, PEOPLE, Timer, Toggle } from "../_ui";
import { CodingPanel } from "./CodingPanel";
import { Overlays, useOverlay, type Overlay } from "./Overlays";
import { SelfView } from "./SelfView";
import { morph, useClock, useLevel, useNarrow, type Media } from "./useMedia";
import "./room.css";

const REPORT = "/lab/cabin/report?state=writing";

export type Phase = "speaking" | "listening" | "thinking" | "ended";
export interface RoomStart { ask: number; phase: Phase; seconds: number; muted?: boolean; overlay?: Overlay; /** The question after this one, when it is not simply the next. */ then?: number; /** Stay in this moment, so it can be looked at. */ hold?: boolean }
export const LIVE: RoomStart = { ask: 0, phase: "speaking", seconds: 0 };

function YourLevel({ media, muted }: { media: Media; muted: boolean }) {
  const level = useLevel(media.analyser, true);
  return <LevelDots level={muted ? 0 : level} />;
}

export function Room({ media, start, setup }: { media: Media; start: RoomStart; setup: InterviewSetup }) {
  const { name, first } = PEOPLE[setup.persona];
  // The held moments of the lab count through the full script, whatever length was chosen.
  const rounds = useMemo(() => (start === LIVE ? roundsOf(setup) : ROUNDS), [start, setup]);
  const asks = useMemo(() => interviewScript(setup, rounds).filter((t) => t.who === "interviewer"), [setup, rounds]);
  const last = asks.length - 1;
  const codingAt = asks.findIndex((t) => t.round === "dsa");
  const [{ ask, phase, then, hold }, setMoment] = useState(start);
  const [muted, setMuted] = useState(start.muted ?? false);
  const [overlay, setOverlay] = useOverlay(start.overlay ?? null);
  const [code, setCode] = useState(codingAt >= 0 && ask > codingAt ? CODE : "");
  const [typed, setTyped] = useState(false); // the person has started typing for themselves
  const narrow = useNarrow();

  const turn = asks[ask];
  const coding = turn.round === "dsa" && phase !== "ended";
  const running = !overlay && phase !== "ended";
  const seconds = useClock(running, start.seconds);

  const go = (to: number, next: Phase) => {
    const change = () => setMoment({ ask: to, phase: next, seconds: 0 });
    if ((asks[to].round === "dsa" && next !== "ended") !== coding) morph(change);
    else change();
  };
  const step = () => {
    if (phase === "speaking") go(ask, "listening");
    else if (phase === "listening") go(ask, ask === last ? "ended" : "thinking");
    else go(then ?? ask + 1, "speaking");
  };

  // The script. It waits while something is open, while you are muted, and for as long as you type yourself.
  const next = useRef(step);
  useEffect(() => { next.current = step; });
  const wait = !running || hold || (phase === "listening" && (muted || (ask === codingAt && typed)));
  useEffect(() => {
    if (wait) return;
    const ms = phase === "speaking" ? asks[ask].text.split(" ").length * 230 + 1400 : phase === "thinking" ? 2200 : ask === codingAt ? CODE.length * 34 + 3000 : 6500;
    const t = setTimeout(() => next.current(), ms);
    return () => clearTimeout(t);
  }, [ask, asks, codingAt, phase, wait]);

  // Nikhil's code, typed while he talks.
  const typing = coding && ask === codingAt && phase === "listening" && !typed && !overlay && !narrow;
  useEffect(() => {
    if (!typing) return;
    const t = setInterval(() => setCode((c) => CODE.slice(0, c.length + 2)), 68);
    return () => clearInterval(t);
  }, [typing]);

  const round = rounds.findIndex((r) => r.id === turn.round);
  const status = phase === "speaking" ? `${first} is speaking` : phase === "thinking" ? `${first} is thinking` : muted ? "You are muted" : "Listening to you";

  return (
    <AppShell
      left={
        <div className="r-where">
          <Timer seconds={seconds} label="Time so far" />
          <span className="c-small c-muted">{rounds[round].label}<span className="r-of c-faint">, round {round + 1} of {rounds.length}</span></span>
        </div>
      }
      right={phase === "ended" ? <span /> : (
        <>
          <Toggle checked={!muted} onChange={(on) => setMuted(!on)} label={
            <span className="r-mic">{muted ? <MicOff aria-hidden /> : <Mic aria-hidden />}<span className="c-sr">Microphone</span><span className="r-mic-text" aria-hidden>{muted ? "You are muted" : "Microphone"}</span></span>
          } />
          {media.cam === "on" && <SelfView stream={media.video} className="r-self" />}
          <Button kind="danger" size="sm" onClick={() => setOverlay("ending")}>End</Button>
        </>
      )}
    >
      <div className="c-stage r-room" data-coding={coding ? "" : undefined}>
        <h1 className="c-sr">{setup.role} interview at {setup.company} with {name}</h1>
        <div className="r-side">
          <div className="r-scene">
            <DeskScene who={setup.persona} state={phase === "ended" ? "idle" : overlay ? "listening" : phase} crop={coding || narrow ? "close" : "wide"} />
          </div>
          {phase === "ended" ? (
            <div className="r-end">
              <h2 className="c-title">That was the interview.</h2>
              <p className="c-lead">Your report usually takes under a minute. It will also be on your home page.</p>
              <ButtonLink href={REPORT} size="lg">See my report</ButtonLink>
            </div>
          ) : (
            <div className="r-words">
              <div className="r-status">
                {phase === "listening" && <YourLevel media={media} muted={muted || !!overlay} />}
                <p role="status" data-muted={muted && phase === "listening" ? "" : undefined}>{status}</p>
              </div>
              <Caption text={turn.text} size={coding ? "md" : "lg"} pace={phase === "speaking" ? 200 : 0} className={phase === "speaking" ? "" : "r-said"} />
            </div>
          )}
        </div>
        {coding && <CodingPanel code={code} editor={!narrow} onCode={(c) => { setTyped(true); setCode(c); }} onDone={() => setMoment({ ask, phase: "thinking", then: asks.findIndex((t) => t.round === "project"), seconds: 0 })} />}
      </div>
      <Overlays show={overlay} onChange={setOverlay} ending={{ title: "End the interview?", stay: "Keep going", hold: "Hold to end and see my report", report: REPORT }} />
    </AppShell>
  );
}
