"use client";

import { useState } from "react";
import { QUICK_ROUNDS, ROUNDS, type RoundId } from "../_data";
import { Nameplate, Segmented } from "../_ui";

/* One question a round, from the example interview in _data.ts. */
const ASKS: Record<RoundId, string> = {
  intro: "Tell me about yourself, and what brought you to backend work.",
  technical: "What happened when two customers asked for the same slot at the same moment?",
  behavioral: "Tell me about a time you disagreed with a teammate. What did you do?",
  dsa: "Open your editor. Talk me through it as you type.",
  project: "On the college attendance app, which part was yours and which was the team's?",
  wrapup: "Is there anything you'd like to ask me?",
};
const LENGTHS = [{ value: "full", label: "Full, 45 minutes" }, { value: "quick", label: "Quick, 6 minutes" }] as const;

/** Section 1: you have just scrolled out of the coding round, so this is where it sits in the whole interview. */
export function Rounds() {
  const [length, setLength] = useState<(typeof LENGTHS)[number]["value"]>("full");
  return (
    <section className="c-stage cl-rounds" aria-labelledby="cl-rounds">
      <div className="cl-rounds-words">
        <h2 id="cl-rounds" className="c-title">That was round four of six.</h2>
        <p className="c-lead">A full interview takes about 45 minutes. When you are short on time, the quick one takes about 6 and leaves out DSA and Project.</p>
        <Segmented label="Length of the interview" options={LENGTHS} value={length} onChange={setLength} />
      </div>
      <div>
        <ol className="c-panel cl-order">
          {ROUNDS.map(({ id, label }) => {
            const skipped = length === "quick" && !QUICK_ROUNDS.includes(id);
            return (
              <li key={id} data-skipped={skipped ? "" : undefined} data-here={id === "dsa" && !skipped ? "" : undefined}>
                <h3>{label}{skipped && <span className="c-sr">, not in a quick interview</span>}</h3>
                <p>{ASKS[id]}</p>
                {id === "dsa" && <Nameplate name="You were here" lit={!skipped} />}
              </li>
            );
          })}
        </ol>
        <p className="c-small c-faint cl-order-note">Questions from an example. Yours follow your role, your resume and what you just said. The DSA round is for coding roles.</p>
      </div>
    </section>
  );
}
