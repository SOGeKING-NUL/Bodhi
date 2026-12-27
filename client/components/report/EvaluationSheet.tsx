import type { ReactNode } from "react";
import type { Report } from "@/lib/api";
import { Marks, Stamp } from "@/components/cabin/paper/pen";
import { Leaders, Paper, Particular, Particulars, SectionBar, Sheet } from "@/components/cabin/paper/sheet";
import { Sheets } from "@/components/cabin/paper/Sheets";
import { PenLines } from "./PenLines";
import "./sheet.css";

export interface CoverProps {
  /** As much of the report as is known. What is missing keeps its dots. */
  report?: Partial<Report>;
  date?: string;
  /** "writing" while the pen is on it, "blank" before anybody has marked it. */
  state?: "marked" | "writing" | "blank";
  /** Printed at the right of the bar. */
  aside?: string;
  as?: "h1" | "h2" | "h3";
  /** Anything more to go on the same sheet. */
  children?: ReactNode;
}

const PAPER = { interview: "Paper A: Interview", gd: "Paper B: Group discussion" };
const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

/** The first sheet: who sat, for what, the ringed marks, the band as a stamp, and what the interviewer made of it. */
export function Cover({ report: r = {}, date, state = "marked", aside = "Practice", as: Title = "h1", children }: CoverProps) {
  const gd = r.kind === "gd", scored = r.overall_score != null;
  const post = gd ? r.topic : [r.role, r.company].filter(Boolean).join(" at ");
  return (
    <Sheet className="ev-cover">
      <Title className="sheet-title">Evaluation sheet</Title>
      <p className="sheet-title-hi mt-2" lang="hi">मूल्यांकन पत्रक</p>
      <SectionBar as="div" aside={aside} className="mt-6">{r.kind ? PAPER[r.kind] : "Practice paper"}</SectionBar>
      <Particulars className="grid-cols-2 border-t-0 md:grid-cols-6">
        <Particular label="Candidate" known={!!r.name} className="col-span-2">{r.name}</Particular>
        <Particular label={gd ? "Topic" : "Post"} known={!!post} className="col-span-2 md:col-span-4">{post}</Particular>
        <Particular label={gd ? "The room (AI)" : "Interviewer (AI)"} known={!!r.with} className="col-span-2 md:col-span-3">{r.with}</Particular>
        <Particular label="Date" known={!!date} className="md:col-span-2">{date && day(date)}</Particular>
        <Particular label="Duration" known={r.minutes != null}>{r.minutes != null && (r.minutes < 1 ? "Under a minute" : `${r.minutes} min`)}</Particular>
      </Particulars>
      <div className="ev-score">
        {state === "marked" && <>
          {scored && <Marks value={r.overall_score ?? 0} />}
          <Stamp size={scored ? "lg" : "md"} tilt={scored ? -6 : -3} className="ev-mark">{r.band}</Stamp>
        </>}
      </div>
      {state === "marked" ? (
        <div>
          {r.headline && <h2 className="heading mb-3 text-[1.75rem] text-balance">{r.headline}</h2>}
          {r.summary && <p>{r.summary}</p>}
        </div>
      ) : state === "writing" ? <PenLines /> : <div className="grid gap-3">{[0, 1, 2].map((n) => <Leaders key={n} loading block />)}</div>}
      {children}
    </Sheet>
  );
}

/** The whole set for one session, or the first sheet with nothing on it yet while it is being fetched. */
export function EvaluationSheet({ report, date, aside, className }: { report?: Report; date?: string; aside?: string; className?: string }) {
  return <Paper className={className}><div className="set"><Cover report={report} date={date} aside={aside} state={report ? "marked" : "blank"} />{report && <Sheets r={report} />}</div></Paper>;
}
