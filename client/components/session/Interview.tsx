"use client";

import { Mic, MicOff } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, ButtonLink, Caption, DeskScene, Toggle } from "@/components/cabin/ui";
import type { SessionInfo } from "@/lib/api";
import { personaOf } from "@/lib/data";
import { Frame } from "../Frame";
import { morph, useNarrow } from "../screen";
import { Clock } from "./Clock";
import { CodingPanel } from "./CodingPanel";
import { Hearing } from "./Hearing";
import { Overlays } from "./Overlays";
import { SelfView } from "./SelfView";
import { TypedAnswer } from "./TypedAnswer";
import type { Call } from "./useCall";
import { useLife } from "./useLife";
import "./room.css";

function MicSwitch({ muted, onMute }: { muted: boolean; onMute: (off: boolean) => void }) {
  return (
    <Toggle checked={!muted} onChange={(on) => onMute(!on)} label={
      <span className="r-mic">
        <span className="r-mic-swap" aria-hidden><Mic data-off={muted ? "" : undefined} /><MicOff data-off={muted ? undefined : ""} /></span>
        <span className="c-sr">Microphone</span>
        <span className="r-mic-swap r-mic-text" aria-hidden><span data-off={muted ? "" : undefined}>Microphone</span><span data-off={muted ? undefined : ""}>You are muted</span></span>
      </span>
    } />
  );
}

export interface RoomProps { info: SessionInfo; call: Call; camera: MediaStream | null }

/** Across the desk from one interviewer. */
export function Interview({ info, call, camera }: RoomProps) {
  const { room, said, speaking, thinking, muted, link } = call;
  const life = useLife(info, call, camera);
  const narrow = useNarrow();
  const [asking, setAsking] = useState(false);
  const [draft, setDraft] = useState("");
  const who = personaOf(info.setup.persona), first = who.name.split(" ")[0];

  // The editor opens when a problem is put on the table and goes when it is taken away; the desk makes room for it.
  const problem = room?.problem ?? null;
  const [onTable, setOnTable] = useState(problem);
  useEffect(() => { if (problem?.title !== onTable?.title) morph(() => setOnTable(problem)); }, [problem, onTable]);
  const coding = onTable && !life.ended;

  const rounds = room?.rounds ?? [], round = rounds.findIndex((r) => r.id === room?.round);
  const typed = link === "live" && !life.ended && !!(call.deaf || draft); // their hearing may come back while you type: what you have typed stays
  const listening = link === "live" && !!said && !speaking && !thinking && !call.deaf;
  const status = link === "connecting" ? "Connecting" : link === "reconnecting" ? "The connection dropped. Getting you back in." : link !== "live" ? ""
    : !said ? `${first} is joining` : speaking ? `${first} is speaking` : thinking ? `${first} is thinking` : call.deaf ? `${first} is waiting for your answer` : muted ? "You are muted" : "Listening to you";

  return (
    <Frame
      left={room && (
        <div className="r-where">
          <Clock room={room} running={link === "live"} of={`of about ${room.minutes} min`} />
          {round >= 0 && <span className="c-small c-muted">{rounds[round].label}<span className="r-of c-faint">, round {round + 1} of {rounds.length}</span></span>}
        </div>
      )}
      right={life.ended ? <span /> : (
        <>
          <MicSwitch muted={muted} onMute={call.mute} />
          <SelfView stream={camera} name={info.setup.name} video={life.video} className="r-self" />
          <Button kind="danger" size="sm" onClick={() => setAsking(true)}>End</Button>
        </>
      )}
    >
      <div className="c-stage r-room" data-coding={coding ? "" : undefined} data-typed={typed ? "" : undefined}>
        <h1 className="c-sr">{info.title}, with {who.name}</h1>
        <div className="r-side">
          <div className="r-scene">
            <DeskScene who={who.id} present={!!room} state={life.ended ? "idle" : speaking ? "speaking" : thinking ? "thinking" : "listening"} crop={coding || narrow ? "close" : "wide"} />
          </div>
          {life.ended ? (
            <div className="r-end">
              <h2 className="c-title">That was the interview.</h2>
              <p className="c-lead">Your report usually takes under a minute. It will also be on your home page.</p>
              <ButtonLink href={life.report} size="lg">See my report</ButtonLink>
            </div>
          ) : (
            <div className="r-words">
              <div className="r-status">
                {listening && !muted && <Hearing read={call.hearing} />}
                <p key={status} role="status" data-muted={muted && listening ? "" : undefined}>{status}</p>
              </div>
              {call.silent && link === "live" && <p role="status" className="r-notice c-small">{call.silent}</p>}
              {call.notice && link === "live" && <p role="status" className="r-notice c-small">{call.notice}</p>}
              <Caption text={said?.text ?? ""} size={coding ? "md" : "lg"} pace={speaking ? 200 : 0} className={speaking ? "" : "r-said"} />
              <p className="r-mine">{muted && !typed ? "" : call.mine}</p>
              {typed && <TypedAnswer why={call.deaf} draft={draft} onDraft={setDraft} onTyping={call.typing} onSend={call.answer} />}
            </div>
          )}
        </div>
        {coding && <CodingPanel key={onTable.title} problem={onTable} saved={room?.code ?? ""} editor={!narrow} busy={speaking} onCode={call.code} />}
      </div>
      <Overlays call={call} life={life} asking={asking} onAsk={setAsking} words={{ title: "End the interview?", stay: "Keep going", hold: "Hold to end and see my report" }} />
    </Frame>
  );
}
