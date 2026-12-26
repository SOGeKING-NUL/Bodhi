"use client";

import Link from "next/link";
import { useState } from "react";
import { PERSONAS } from "@/lib/data";
import { DISCUSSION_SETUP } from "../_data";
import { DeskScene, INTERVIEWERS, Nameplate, PEERS, PEOPLE, Peg, Segmented, TableScene, type InterviewerId, type PegId, type PegState, type TableSpeaker } from "../_ui";
import { Block, Chapter, Spec } from "./parts";

const ROOM: PegId[] = ["moderator", ...PEERS];
const EVERYONE: PegId[] = [...INTERVIEWERS, ...ROOM];
const STATES: { value: PegState; label: string }[] = [
  { value: "idle", label: "At rest" }, { value: "speaking", label: "Speaking" }, { value: "listening", label: "Listening" }, { value: "thinking", label: "Thinking" },
];
const FLOOR = [{ value: "moderator", label: "Moderator" }, { value: "meera", label: "Meera" }, { value: "you", label: "You" }, { value: "nobody", label: "Nobody" }] as const;

export function People() {
  return (
    <Chapter id="people" title="People" note={<>Four interviewers, a moderator and six other candidates: eleven clay figures, sculpted from one kind of head and one kind of body, then painted. What you see here are pictures taken of the sculpts. They are made things on purpose, because the voices are AI. <Link className="c-link" href="/lab/cabin/people">Turn one round</Link>.</>}>
      <ul className="pk-cast">
        {INTERVIEWERS.map((id, i) => (
          <li key={id} className="c-hops">
            <div className="pk-stand"><Peg who={id} size={120} /></div>
            <p className="c-heading">{PEOPLE[id].name}</p>
            <p>{PERSONAS[i].title}, {PERSONAS[i].place}</p>
            <p className="c-muted">{PERSONAS[i].style}</p>
          </li>
        ))}
      </ul>
      <ul className="pk-cast pk-cast-room">
        {ROOM.map((id) => (
          <li key={id} className="c-hops"><div className="pk-stand"><Peg who={id} size={120} /></div><Nameplate name={PEOPLE[id].first} /></li>
        ))}
      </ul>
      <Block wide title="Four states each" note="Speaking bobs and carries two arcs. Listening tilts the head towards you, thinking tilts it a little away. Under reduced motion they hold still in the same poses.">
        <div className="pk-states">
          <div className="pk-states-names" aria-hidden><span />{STATES.map((s) => <span key={s.value}>{s.label}</span>)}</div>
          {EVERYONE.map((id) => (
            <div key={id} className="pk-states-who">
              <span>{PEOPLE[id].first}</span>
              {STATES.map((s) => <div key={s.value}><Peg who={id} size={72} state={s.value} label={`${PEOPLE[id].first}, ${s.label.toLowerCase()}`} /></div>)}
            </div>
          ))}
        </div>
      </Block>
      <Block title="Sizes and plates" note="Four sizes, feet on one line. The plate lights up for whoever has the floor.">
        <div className="pk-sizes">
          {([32, 48, 72, 120] as const).map((s) => <Spec key={s} name={`${s} px`}><Peg who="rajesh" size={s} /></Spec>)}
          <Spec name="Plate"><Nameplate name="Rajesh" /></Spec>
          <Spec name="Plate, lit"><Nameplate name="Rajesh" lit /></Spec>
        </div>
      </Block>
    </Chapter>
  );
}

export function Rooms() {
  const [who, setWho] = useState<InterviewerId>("priya");
  const [state, setState] = useState<PegState>("speaking");
  const [floor, setFloor] = useState<(typeof FLOOR)[number]["value"]>("meera");
  const speaking: TableSpeaker = floor === "nobody" ? null : floor;
  return (
    <Chapter id="rooms" title="Rooms" note="An interview happens across a desk and a discussion round a table. Both follow the time of day, and both know who is speaking.">
      <div className="pk-stage">
        <DeskScene who={who} state={state} />
        <div className="pk-stage-bar">
          <Segmented label="Who sits across the desk" options={INTERVIEWERS.map((id) => ({ value: id, label: PEOPLE[id].first }))} value={who} onChange={setWho} />
          <Segmented label="What they are doing" options={STATES} value={state} onChange={setState} />
        </div>
      </div>
      <div className="pk-crops">
        <Spec name="The coding round: the laptop is turned to you"><DeskScene who="rajesh" state="listening" laptop="yours" /></Spec>
        <Spec name="Close, for phones and narrow columns"><DeskScene who="meenakshi" state="thinking" crop="close" /></Spec>
        <Spec name="Before they come in"><DeskScene who="arjun" present={false} crop="close" /></Spec>
      </div>
      <div className="pk-table">
        <TableScene peers={DISCUSSION_SETUP.peers} speaking={speaking} />
        <div>
          <h3 className="c-heading">Who has the floor?</h3>
          <p className="c-muted mt-2 mb-6">The light moves to them and their plate lights up. When it is you, it is your chair.</p>
          <Segmented label="Who has the floor" options={FLOOR} value={floor} onChange={setFloor} full />
          <div className="pk-table-small">
            <Spec name="Taking their seats"><TableScene peers={["dev", "ananya", "sana"]} labels={false} present={["moderator", "dev"]} /></Spec>
            <Spec name="Your chair, before you join"><TableScene peers={["dev", "ananya", "sana"]} labels={false} youLit /></Spec>
          </div>
        </div>
      </div>
    </Chapter>
  );
}
