"use client";

import { useEffect, useState } from "react";
import { PERSONAS } from "@/lib/data";
import { INTERVIEW_SCRIPT, ME, PROBLEM, ROUNDS, SETUP } from "../_data";
import { Button, Clock, cx, Label, Sheet, SpeakerLine, Squiggle, Stamp, Switch, TypedCaption, useLabName } from "../_ui";
import { Frame, Head } from "./Frame";
import { Overlays, useOverlay, type Overlay } from "./Overlays";
import { RoughWork } from "./RoughWork";
import { useClock, type Media } from "./useMedia";

const REPORT = "/lab/admit/report";
const { role, company, persona } = SETUP.interview;
const PANEL = PERSONAS.find((p) => p.id === persona) ?? PERSONAS[0];

/** Each question with the answer that follows it, and that answer's code. */
const QUESTIONS = INTERVIEW_SCRIPT.flatMap((turn, i) => {
  if (turn.who === "you") return [];
  const answer = INTERVIEW_SCRIPT[i + 1];
  return [{ ...turn, answer: answer?.text ?? "", code: answer?.code }];
});
const LAST_CODE = QUESTIONS.findLast((q) => q.code)?.code ?? "";

type Phase = "speaking" | "listening" | "thinking" | "ended";
export interface RoomStart {
  at: number;
  phase: Phase;
  seconds: number;
  muted?: boolean;
  overlay?: Overlay;
  /** stay on this moment instead of playing on */
  hold?: boolean;
}
export const LIVE: RoomStart = { at: 0, phase: "speaking", seconds: 0 };

export function Room({ media, start }: { media: Media; start: RoomStart }) {
  const candidate = useLabName() || ME.full_name;
  const [{ at, phase }, setNow] = useState({ at: start.at, phase: start.phase });
  const [muted, setMuted] = useState(!!start.muted);
  const [showProblem, setShowProblem] = useState(true);
  const [code, setCode] = useState(start.at > 3 || (start.at === 3 && start.phase === "listening") ? LAST_CODE : "");
  const [writing, setWriting] = useState<"no" | "now" | "done">(code ? "done" : "no");
  const [ownCode, setOwnCode] = useState(false);
  const cover = useOverlay(start.overlay);

  const q = QUESTIONS[at];
  const coding = q.round === "dsa" && phase !== "ended";
  const still = !!start.hold || !!cover.overlay;
  const seconds = useClock(!still && phase !== "ended", start.seconds);
  const round = ROUNDS.findIndex((r) => r.id === q.round);

  const answered = () => setNow({ at, phase: at === QUESTIONS.length - 1 ? "ended" : "thinking" });

  // The script plays on a timer. It waits while you are muted, and once you write your own code it waits for "I'm done".
  useEffect(() => {
    if (still || phase === "speaking" || phase === "ended" || (phase === "listening" && (muted || (coding && ownCode)))) return;
    const wait = phase === "thinking" ? 1800 : q.code ? 12000 : Math.min(8000, 4000 + q.answer.length * 20);
    const t = setTimeout(() => (phase === "thinking" ? setNow({ at: at + 1, phase: "speaking" }) : answered()), wait);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `answered` only reads at and phase
  }, [still, phase, at, muted, coding, ownCode, q]);

  const spoken = () => {
    if (start.hold || phase !== "speaking") return;
    setNow({ at, phase: "listening" });
    if (q.code && writing === "no") setWriting("now");
  };

  const yours = phase === "listening" && !cover.overlay;
  return (
    <Frame controls={phase !== "ended" && (
      <>
        <Switch checked={muted} onChange={setMuted}>Mute</Switch>
        <Button variant="danger" size="sm" onClick={() => cover.setOverlay("ending")}>End</Button>
      </>
    )}>
      <Sheet className={cx("room", coding && "room--coding")}>
        <Head hi="मौखिक उत्तर पत्रक" title="Oral answer sheet" aside="Practice interview" media={media} cells={[
          { label: "Candidate", hi: "नाम", value: candidate, extra: true },
          { label: "Paper", value: `${role}, ${company}`, extra: true },
          { label: "Round", value: `${ROUNDS[round].label}, ${round + 1} of ${ROUNDS.length}` },
          { label: "Time elapsed", hi: "समय", value: <Clock seconds={seconds} label="" /> },
        ]} />

        {phase === "ended" ? (
          <div className="grid justify-items-center gap-6 py-16 text-center">
            <Stamp size="lg" tilt={-5} land>Ended</Stamp>
            <p className="max-w-[40ch] text-balance">That is the end of the interview. Your report covers everything you said, and a stronger version of each answer.</p>
            <Button size="lg" href={REPORT}>See my report</Button>
          </div>
        ) : (
          <div className="room-grid">
            <SpeakerLine className="room-who" name={PANEL.name} title={PANEL.title} state={phase} />
            <div className="room-q">
              <span className="room-q__no" aria-hidden>Q{at + 1}.</span>
              {/* a fresh question is typed out; a moment held for the lab is shown whole */}
              <TypedCaption text={q.text.replace("Nikhil", candidate.split(" ")[0])} instant={at === start.at && start.phase !== "speaking"} onDone={spoken} />
            </div>

            {coding && (
              <section className="room-problem" aria-label="The problem">
                <div className="flex items-center justify-between gap-4">
                  <Label>The problem</Label>
                  <Button variant="quiet" size="sm" aria-expanded={showProblem} onClick={() => setShowProblem(!showProblem)}>{showProblem ? "Hide problem" : "Show problem"}</Button>
                </div>
                {showProblem && (
                  <div className="typed">
                    <h2 className="font-bold">{PROBLEM.title}</h2>
                    <p className="mt-2">{PROBLEM.statement}</p>
                    <pre className="mt-3 whitespace-pre-wrap font-[inherit]">{PROBLEM.example}</pre>
                  </div>
                )}
              </section>
            )}

            <section className="room-answer" aria-label="Your answer">
              <div className="flex min-h-7 items-center justify-between gap-4">
                <Label hi="उत्तर"><span className="hl" data-on={(yours && !muted) || undefined}>Your answer (spoken)</span></Label>
                <p className={cx("small", muted && "hand hand--marker")} role="status">{muted ? "You are muted" : yours ? "Listening to you" : ""}</p>
              </div>
              <div className="room-answer__lines ruled"><Squiggle active={yours && !muted && writing !== "now"} level={media.level} className="h-16" /></div>
            </section>

            {coding && (
              <RoughWork code={code} onCode={setCode} typed={writing === "now" && !still ? q.code : undefined} onTyped={() => setWriting("done")}
                onEdit={(mine) => { setWriting("done"); setOwnCode(true); setCode(mine); }}
                action={<Button disabled={!yours} className="ml-auto" onClick={() => { setOwnCode(false); answered(); }}>I&rsquo;m done</Button>} />
            )}
          </div>
        )}
        <Overlays {...cover} ask="End the interview?" report={REPORT} />
      </Sheet>
    </Frame>
  );
}
