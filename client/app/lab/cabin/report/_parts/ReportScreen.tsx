"use client";

import { useEffect, useState } from "react";
import { PERSONAS } from "@/lib/data";
import { DISCUSSION_REPORT, DISCUSSION_REPORT_DATE, DISCUSSION_SETUP, discussionReport, INTERVIEW_REPORT, INTERVIEW_REPORT_DATE, INTERVIEW_SETUP, interviewReport, MODERATOR_NAME } from "../../_data";
import { AppShell, Button, ButtonLink, DeskScene, LabStates, PEOPLE, ProgressButton, TableScene, useLabState } from "../../_ui";
import { keep, useChoices } from "../../session/choices";
import { morph, reducedMotion } from "../../session/useMedia";
import { AtDesk } from "./AtDesk";
import { Cover, EvaluationSheet } from "./EvaluationSheet";
import { PRESS_MS } from "./Press";
import "./report.css";

const LAB = "/lab/cabin";
/** "writing" is where a room hands over; "yours" is that same report, opened later from the home page. */
const STATES = ["ready", "writing", "yours", "failed", "missing"] as const;
const WRITING_MS = 7000;
/** Long enough to read the band before the sheet is lifted. */
const LOOK_MS = 700;

type View = (typeof STATES)[number] | "stamping";

/** One report, in every state it can be in. It is marked at the desk or at the round table you were just at, stamped, and handed to you. */
export function ReportScreen({ kind }: { kind: "interview" | "gd" }) {
  const state = useLabState(STATES);
  const gd = kind === "gd";
  const { interview, discussion } = useChoices();
  const mine = state === "writing" || state === "yours";
  const talk = mine ? interview : undefined, table = mine ? discussion : undefined;
  const r = gd ? (table ? discussionReport(table) : DISCUSSION_REPORT) : talk ? interviewReport(talk) : INTERVIEW_REPORT;
  const chosen = gd ? table : talk;
  const date = chosen ? chosen.done : gd ? DISCUSSION_REPORT_DATE : INTERVIEW_REPORT_DATE;
  const who = (talk ?? INTERVIEW_SETUP).persona;
  const peers = (table ?? DISCUSSION_SETUP).peers;

  // Writing really ends, and "Try again" really tries: both arrive at the report.
  const [moved, setMoved] = useState<{ from: string; to: View } | null>(null);
  const view: View = moved?.from === state ? moved.to : state;
  useEffect(() => {
    const go = (to: View) => setMoved({ from: state, to });
    if (view === "writing") {
      const t = setTimeout(() => {
        const done = new Date().toISOString();
        if (talk && !gd) keep({ interview: { ...talk, done } });
        if (table && gd) keep({ discussion: { ...table, done } });
        go(reducedMotion() ? "ready" : "stamping");
      }, WRITING_MS);
      return () => clearTimeout(t);
    }
    if (view === "stamping") {
      const t = setTimeout(() => morph(() => { go("ready"); scrollTo(0, 0); }), PRESS_MS + LOOK_MS);
      return () => clearTimeout(t);
    }
  }, [view, state, gd, talk, table]);

  const again = `${LAB}/${gd ? "discussion" : "interview"}`;
  const name = gd ? MODERATOR_NAME : PEOPLE[who].name;
  const missing = view === "missing", stamping = view === "stamping";

  return (
    <AppShell>
      {view === "ready" || view === "yours" ? (
        <div className="c-stage ev-page" data-handed={moved ? "" : undefined}>
          <aside className="ev-rail" aria-label="Who marked it">
            <div className="ev-by">
              <div className="ev-figure">{gd ? <TableScene peers={peers} labels={false} youLit /> : <DeskScene who={who} crop="close" />}</div>
              <div>
                <p className="c-heading">Marked by {name} (AI)</p>
                <p className="c-small c-muted">{gd ? "The moderator" : PERSONAS.find((p) => p.id === who)?.title}</p>
              </div>
            </div>
            <div className="ev-go">
              <ButtonLink href={again} wide>Practise again</ButtonLink>
              <ProgressButton kind="secondary" wide busyLabel="Preparing the PDF" doneLabel="Open the PDF" duration={1400} onNext={() => window.print()}>Save as PDF</ProgressButton>
              {r.attention.length > 0 && <p className="c-small c-muted">The camera checks ran in your browser. Your video was never uploaded.</p>}
            </div>
          </aside>
          <EvaluationSheet report={r} date={date} className="ev-sheets" />
        </div>
      ) : (
        <AtDesk who={gd ? peers : who} state={view === "writing" ? "thinking" : "idle"} present={!missing} stamping={stamping}
          sheet={missing ? undefined : <Cover report={r} date={date} state={stamping ? "marked" : view === "writing" ? "writing" : "blank"} />}>
          {view === "failed" || missing ? (
            <div role="alert">
              <h1 className="c-title">{missing ? "There is no report here" : "We couldn't write this report"}</h1>
              <p className="c-lead">{missing ? "The session may not have been finished." : "Your answers are saved, so it is worth trying again."}</p>
              <div className="ev-words-go">
                {missing ? <ButtonLink href={again}>Start a new one</ButtonLink> : <Button onClick={() => setMoved({ from: state, to: "writing" })}>Try again</Button>}
                <ButtonLink href={`${LAB}/home`} kind="secondary">Back to home</ButtonLink>
              </div>
            </div>
          ) : (
            <div role="status">
              <h1 className="c-title">{stamping ? "Your report is ready" : "Writing your report"}</h1>
              <p className="c-lead">{stamping ? `Marked and stamped by ${gd ? "the moderator" : PEOPLE[who].first}.` : "We are reading through your answers. This usually takes under a minute, and the report will also be on your home page."}</p>
            </div>
          )}
        </AtDesk>
      )}
      <LabStates states={STATES} />
    </AppShell>
  );
}
