"use client";

import { useEffect, useState } from "react";
import { Button, ButtonLink, Caption, HoldKey, PEOPLE, TableScene, type PegId } from "@/components/cabin/ui";
import { Frame } from "../Frame";
import { Clock } from "./Clock";
import { Hearing } from "./Hearing";
import type { RoomProps } from "./Interview";
import { Overlays } from "./Overlays";
import { SelfView } from "./SelfView";
import { useLife } from "./useLife";
import "./gd.css";

const isPerson = (id?: string): id is PegId => !!id && id in PEOPLE;
/** Said when nobody is speaking and it is up to you. */
const YOURS = {
  open: ["The floor is open. Anyone can start."],
  summary: ["Time to sum up.", "Say what the room agreed on, and where it differed."],
};
/** The space bar belongs to the key, so nothing else may keep the focus. */
const letGo = () => requestAnimationFrame(() => (document.activeElement as HTMLElement | null)?.blur());

/** The round table: a moderator, three others and you, who speak by holding a key. */
export function Discussion({ info, call, camera }: RoomProps) {
  const { room, said, speaking, mine, holding, link } = call;
  const life = useLife(info, call, camera);
  const [asking, setAsking] = useState(false);
  const [cut, setCut] = useState(""); // who you came in on, for as long as you hold

  useEffect(() => { letGo(); }, []);
  useEffect(() => { if (link === "live") letGo(); }, [link]); // a dialog that closes gives the focus back to what opened it

  const [a, b, c] = (room?.seats ?? []).map((s) => s.id).filter(isPerson);
  const seated = !!room && link !== "connecting" || !!said;
  const nameOf = (id?: string) => (id === "moderator" ? room?.moderator : room?.seats?.find((s) => s.id === id)?.name) ?? "";
  const talking = speaking && isPerson(said?.speaker) ? said.speaker : null;
  const yours = !speaking && !mine && room?.phase && room.phase !== "discuss" && said ? YOURS[room.phase] : null;

  const hold = (down: boolean) => {
    if (down) setCut(talking && talking !== "moderator" ? nameOf(talking) : "");
    call.hold(down);
  };
  const line = link === "connecting" ? "Connecting" : link === "reconnecting" ? "The connection dropped. Getting you back in." : !said ? "Everyone is taking their seats." : "";

  return (
    <Frame
      left={room && <div className="g-where"><Clock room={room} running={link === "live"} /><span className="c-small c-muted">of {room.minutes} min</span></div>}
      right={life.ended ? <span /> : (
        <>
          <SelfView stream={camera} name={info.setup.name} video={life.video} className="g-self" />
          <Button kind="danger" size="sm" onClick={() => setAsking(true)}>Leave</Button>
        </>
      )}
    >
      <div className="c-stage g-room">
        <h1 className="c-heading g-topic">{info.title}</h1>
        <div className="g-table" data-waiting={a ? undefined : ""} aria-hidden={!a || undefined}>
          <TableScene peers={a && b && c ? [a, b, c] : ["kabir", "meera", "aarav"]} speaking={holding ? "you" : talking} youLit={!!yours} present={a && seated ? undefined : []} />
        </div>
        {life.ended ? (
          <div className="g-end">
            <h2 className="c-title">That was the discussion.</h2>
            <p className="c-lead">Your report usually takes under a minute. It will also be on your home page.</p>
            <ButtonLink href={life.report} size="lg">See my report</ButtonLink>
          </div>
        ) : (
          <>
            <div className="g-words">
              {holding ? (
                <div key="you" className="g-line" role="status">
                  <p>Listening to you</p>
                  <Hearing read={call.hearing} />
                  {mine ? <p className="g-under g-mine">{mine}</p> : cut && <p className="g-under">You cut in on {cut}.</p>}
                </div>
              ) : line ? (
                <div key={line} className="g-line" role="status"><p>{line}</p></div>
              ) : yours ? (
                <div key={room?.phase} className="g-line" role="status">{yours.map((t, i) => <p key={t} className={i ? "g-under" : undefined}>{t}</p>)}</div>
              ) : !speaking && mine ? (
                <Caption key="mine" speaker="You" text={mine} pace={0} />
              ) : said && (
                <Caption key="said" speaker={nameOf(said.speaker)} text={said.text} pace={speaking ? 185 : 0} className={speaking ? "" : "g-said"} />
              )}
              {(call.notice || call.silent) && link === "live" && !holding && <p key="notice" role="status" className="c-small g-notice">{call.notice || call.silent}</p>}
            </div>
            <div className="g-key"><HoldKey holding={holding} onHold={hold} disabled={link !== "live"} /></div>
          </>
        )}
      </div>
      <Overlays call={call} life={life} asking={asking} onAsk={(on) => { setAsking(on); if (!on) letGo(); }} words={{ title: "Leave the discussion?", stay: "Stay", hold: "Hold to leave and see my report" }} />
    </Frame>
  );
}
