"use client";

import { Play, Square } from "lucide-react";
import { useState, type CSSProperties, type KeyboardEvent } from "react";
import { useSample } from "@/components/VoiceSample";
import type { Language } from "@/lib/api";
import { PERSONAS } from "@/lib/data";
import { Nameplate } from "./Nameplate";
import { Peg } from "./Peg";
import { INTERVIEWERS, PEOPLE, type InterviewerId } from "./people";

export interface ShelfProps {
  value: InterviewerId;
  onChange: (id: InterviewerId) => void;
  /** Which recording the play controls use. */
  language: Language;
  /** Also play the sample when someone is chosen, as on the landing page. */
  playOnChoose?: boolean;
}

/** The interviewer picker: four figures on one line. The chosen one steps forward into the lamp. */
export function Shelf({ value, onChange, language, playOnChoose }: ShelfProps) {
  const { playing, toggle } = useSample();
  const [hops, setHops] = useState(0);
  const at = INTERVIEWERS.indexOf(value);
  const chosen = PERSONAS[at];

  const choose = (id: InterviewerId) => {
    if (id === value) return;
    onChange(id);
    setHops((n) => n + 1);
    if (playOnChoose) toggle(id, language);
    else if (playing) toggle(playing, language); // the old voice stops when someone else steps up
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const to = (at + step + INTERVIEWERS.length) % INTERVIEWERS.length;
    choose(INTERVIEWERS[to]);
    e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')[to]?.focus();
  };

  return (
    <div className="c-shelf">
      <div className="c-shelf-line" role="radiogroup" aria-label="Interviewer" onKeyDown={onKey} style={{ "--at": at } as CSSProperties}>
        <span className="c-shelf-pool" aria-hidden><span className="c-pool" /></span>
        {INTERVIEWERS.map((id, i) => {
          const on = id === value, voice = playing === id;
          return (
            <div key={id} className="c-shelf-seat" data-on={on ? "" : undefined}>
              <button type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1} className="c-shelf-peg" aria-label={`${PEOPLE[id].name}, ${PERSONAS[i].title}`} onClick={() => choose(id)}>
                <Peg who={id} size={72} state={voice ? "speaking" : "idle"} hop={on ? hops : 0} />
              </button>
              <Nameplate name={PEOPLE[id].first} lit={on} />
              <button type="button" className="c-shelf-play" aria-pressed={voice} aria-label={`${voice ? "Stop" : "Play"} ${PEOPLE[id].first}'s voice sample`} onClick={() => toggle(id, language)}>
                <span>{voice ? <Square aria-hidden /> : <Play aria-hidden />}</span>
              </button>
            </div>
          );
        })}
      </div>
      <div className="c-shelf-about" aria-live="polite">
        <p className="c-shelf-name">{chosen.name}</p>
        <p className="c-muted">{chosen.title}, {chosen.place}</p>
        <p>{chosen.style}</p>
      </div>
    </div>
  );
}
