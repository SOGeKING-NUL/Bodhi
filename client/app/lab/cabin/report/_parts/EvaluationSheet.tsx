import type { ReactNode } from "react";
import type { Report } from "@/lib/api";
import { Marks, Stamp } from "../../_paper/pen";
import { Leaders, Paper, Particular, Particulars, SectionBar, Sheet } from "../../_paper/sheet";
import { Sheets } from "../../_paper/Sheets";
import { PenLines } from "./PenLines";
import "./sheet.css";

export interface CoverProps {
  report: Report;
  /** When it was marked. Left out, the box keeps its dots. */
  date?: string;
  /** "writing" while the pen is on it, "blank" when nobody has marked it. */
  state?: "marked" | "writing" | "blank";
  /** Printed at the right of the bar. */
  aside?: string;
  as?: "h1" | "h2" | "h3";
  /** Anything more to go on the same sheet. */
  children?: ReactNode;
}

const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

/** The first sheet: who sat, for what, the ringed marks, the band as a stamp, and what the interviewer made of it. */
export function Cover({ report: r, date, state = "marked", aside = "Practice", as: Title = "h1", children }: CoverProps) {
  const gd = r.kind === "gd", marked = state === "marked";
  return (
    <Sheet className="ev-cover">
      <Title className="sheet-title">Evaluation sheet</Title>
      <p className="sheet-title-hi mt-2" lang="hi">मूल्यांकन पत्रक</p>
      <SectionBar as="div" aside={aside} className="mt-6">{gd ? "Paper B: Group discussion" : "Paper A: Interview"}</SectionBar>
      <Particulars className="grid-cols-2 border-t-0 md:grid-cols-6">
        <Particular label="Candidate" known className="col-span-2">{r.name}</Particular>
        <Particular label={gd ? "Topic" : "Post"} known className="col-span-2 md:col-span-4">{gd ? r.topic : `${r.role} at ${r.company}`}</Particular>
        <Particular label={gd ? "The room (AI)" : "Interviewer (AI)"} known className="col-span-2 md:col-span-3">{r.with}</Particular>
        <Particular label="Date" known={marked && !!date} className="md:col-span-2">{date && day(date)}</Particular>
        <Particular label="Duration" known>{r.minutes} min</Particular>
      </Particulars>
      <div className="ev-score">
        {marked && <><Marks value={r.overall_score ?? 0} /><Stamp size="lg" tilt={-6} className="ev-mark">{r.band}</Stamp></>}
      </div>
      {marked ? (
        <div>
          <h2 className="heading text-[1.75rem] text-balance">{r.headline}</h2>
          <p className="mt-3">{r.summary}</p>
        </div>
      ) : state === "writing" ? <PenLines /> : <div className="grid gap-3">{[0, 1, 2].map((n) => <Leaders key={n} loading block />)}</div>}
      {children}
    </Sheet>
  );
}

/** The whole set for one session. An interview and a group discussion share the frame and differ in the middle. */
export function EvaluationSheet({ report, date, className = "" }: { report: Report; date?: string; className?: string }) {
  return <Paper className={className}><div className="set"><Cover report={report} date={date} /><Sheets r={report} /></div></Paper>;
}
