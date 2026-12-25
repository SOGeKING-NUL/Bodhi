"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { GD_ROOM, GD_SCRIPT, ME, type DiscussionTurn } from "../_data";
import { Button, Clock, cx, Highlight, HoldStamp, Seal, Sheet, Signature, Squiggle, Stamp, TypedCaption, useLabName } from "../_ui";
import { Frame, Head } from "../session/Frame";
import { Overlays, useOverlay, type Overlay } from "../session/Overlays";
import { useClock, type Media } from "../session/useMedia";
import "./gd.css";

const REPORT = "/lab/admit/report/gd";
type Who = DiscussionTurn["who"];
/** Seats in order round the table; `area` is the place in the plan. */
const SEATS: { who: Who; name: string }[] = [{ who: "moderator", name: GD_ROOM.moderator }, ...GD_ROOM.seats.map((s) => ({ who: s.id as Who, name: s.name })), { who: "you", name: "You" }];
const nameOf = (who: Who) => SEATS.find((s) => s.who === who)?.name ?? "";

/** seating: people sit down. talking: someone speaks. open: nobody does, and the script wants you. you: you hold space. called: the moderator turns to you. */
type Phase = "seating" | "talking" | "open" | "called" | "you" | "ended";
export interface RoomStart { at: number; phase: Phase; seconds: number; cut?: Who; signed?: boolean; overlay?: Overlay; /** stay on this moment instead of playing on */ hold?: boolean }
export const LIVE: RoomStart = { at: 0, phase: "seating", seconds: 0 };

export function Room({ media, start }: { media: Media; start: RoomStart }) {
  const candidate = useLabName() || ME.full_name;
  const first = candidate.split(" ")[0];
  const [now, setNow] = useState<{ at: number; phase: Phase; cut?: Who }>({ at: start.at, phase: start.phase, cut: start.cut });
  const [signed, setSigned] = useState(!!start.signed);
  const [held, setHeld] = useState(!!start.hold);
  const [acted, setActed] = useState(false);
  const cover = useOverlay(start.overlay);
  const { at, phase, cut } = now;
  const turn = GD_SCRIPT[at];
  const still = held || !!cover.overlay;
  const seconds = useClock(!still && phase !== "seating" && phase !== "ended", start.seconds);

  /** The turn after `at`: a scripted one of yours leaves the floor open for you. */
  const follow = (from: number) => {
    const next = GD_SCRIPT[from + 1];
    setNow(next ? { at: from + 1, phase: next.who === "you" ? "open" : "talking" } : { at: from, phase: "ended" });
  };
  const hold = (on: boolean) => {
    if (phase === "seating" || phase === "ended" || cover.overlay) return;
    setHeld(false);
    setActed(false);
    if (on && phase !== "you") {
      const cutting = phase === "talking" || phase === "called";
      // talking over someone when your scripted turn is next is that turn, so the script skips to it
      setNow({ at: cutting && GD_SCRIPT[at + 1]?.who === "you" ? at + 1 : at, phase: "you", cut: phase === "talking" ? turn.who : undefined });
    }
    if (!on && phase === "you") { setSigned(true); follow(at); }
  };

  // The room plays on a timer. When it wants you and you stay silent, the moderator turns to you, and after that the lab acts your turn.
  const [doneTalking, setDoneTalking] = useState(-1);
  const pause = phase === "seating" ? 2600 : phase === "open" ? 6000 : phase === "talking" && doneTalking === at ? (turn.cutIn ? 0 : 900) : phase === "called" && doneTalking === at ? 5000 : phase === "you" && acted ? 6000 : null;
  useEffect(() => {
    if (still || pause == null) return;
    const t = setTimeout(() => {
      if (phase === "seating") setNow({ at: 0, phase: "talking" });
      else if (phase === "talking") follow(at);
      else if (phase === "open") { setDoneTalking(-1); setNow({ at, phase: "called" }); }
      else if (phase === "called") { setActed(true); setNow({ at, phase: "you" }); }
      else { setActed(false); setSigned(true); follow(at); }
    }, pause);
    return () => clearTimeout(t);
  }, [still, pause, phase, at]);

  const speaker: Who | undefined = phase === "talking" ? turn.who : phase === "called" ? "moderator" : phase === "you" ? "you" : undefined;
  const words = phase === "called" ? `${first}, we have not heard from you yet. What do you think?` : turn.text.replace("Nikhil", first);
  const summing = turn.phase === "summary";

  return (
    <Frame controls={phase !== "ended" && <Button variant="danger" size="sm" onClick={() => cover.setOverlay("ending")}>Leave</Button>}>
      <Sheet className="room gd">
        <Head hi="बैठक व्यवस्था" title="Seating plan" aside="Practice group discussion" media={media} cells={[
          { label: "Topic", hi: "विषय", value: <span className="whitespace-normal">{GD_ROOM.topic}</span>, wide: true },
          { label: "Length", value: `${GD_ROOM.minutes} minutes` },
          { label: "Time elapsed", hi: "समय", value: <Clock seconds={seconds} label="" /> },
        ]} />

        {phase === "ended" ? (
          <div className="grid justify-items-center gap-6 py-16 text-center">
            <Stamp size="lg" tilt={-5} land>Ended</Stamp>
            <p className="max-w-[40ch] text-balance">Thank you, everyone. That is time. Your report covers your part in the room and the points nobody raised.</p>
            <Button size="lg" href={REPORT}>See my report</Button>
          </div>
        ) : (
          <>
            <div className="plan">
              <ol className="contents">
                {SEATS.map(({ who, name }, i) => {
                  const on = speaker === who;
                  return (
                    <li key={who} className="seat" style={{ "--seat": i } as CSSProperties} data-seat={i + 1} data-on={on || undefined} data-in={phase !== "seating" || undefined} aria-current={on || undefined}>
                      <Seal name={who === "you" ? "You" : name} initials={who === "moderator" ? "M" : undefined} plain empty={who === "you"} size={40} className="seat__seal" />
                      <div className="min-w-0 flex-1">
                        <p className="seat__name"><span className="seat__no">{i + 1}.</span> {name}</p>
                        <div className="seat__line">
                          {who === "you" && signed && !on
                            ? <Signature name={candidate} size="sm" draw />
                            : on ? <Squiggle active={!cover.overlay} level={who === "you" ? media.level : undefined} className="h-5" />
                            : <span className="label">{who === "moderator" ? "Moderator (AI)" : who === "you" ? "Not signed yet" : "Candidate (AI)"}</span>}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
              <section className="plan__table" aria-label="On the table">
                <p className="label" role="status">
                  {phase === "seating" ? "The room" : phase === "open" ? (summing ? "Time to sum up" : "The floor is open") : phase === "you" ? (cut ? `You cut in on ${nameOf(cut)}` : "You have the floor") : `${nameOf(speaker ?? "moderator")} is speaking`}
                </p>
                {phase === "seating" ? <p className="caption">Everyone is taking their seats.</p>
                  : phase === "open" ? <p className="caption"><Highlight>{summing ? "Time to sum up." : "Anyone can come in."}</Highlight></p>
                  : phase === "you" ? <p className="caption typed--pen">Listening to you</p>
                  : <TypedCaption key={`${at}${phase}`} text={words} onDone={() => setDoneTalking(at)} />}
              </section>
            </div>
            <div className={cx("mt-7 grid justify-items-center gap-3 text-center", phase === "seating" && "invisible")}>
              <HoldStamp holding={phase === "you"} onHold={hold} disabled={phase === "seating" || !!cover.overlay} />
              <p className="small muted">{phase === "talking" || phase === "called" ? "Holding it now cuts them off." : phase === "you" ? "Everyone can hear you." : "Nobody is talking. This is a good moment."}</p>
            </div>
          </>
        )}
        <Overlays {...cover} ask="Leave the discussion?" report={REPORT} />
      </Sheet>
    </Frame>
  );
}
