"use client";

import { useState, type ReactNode } from "react";
import { Button, ButtonLink, DeskScene, ErrorNote, PEERS, PEOPLE, TableScene, type InterviewerId, type PegId } from "@/components/cabin/ui";
import { downloadReport, type Report } from "@/lib/api";
import { PERSONAS } from "@/lib/data";
import { EvaluationSheet } from "./EvaluationSheet";
import "./report.css";

/** The three others at the table, from "Aarav, Meera, Kabir". */
function peersOf(names: string): readonly [PegId, PegId, PegId] {
  const [a, b, c] = names.toLowerCase().split(", ").flatMap((n) => PEERS.filter((p) => p === n));
  return a && b && c ? [a, b, c] : ["kabir", "meera", "aarav"];
}

/** Who marked it. Reports from before the rebuild do not say. */
function MarkedBy({ report: r }: { report: Report }) {
  const gd = r.kind === "gd", persona = PERSONAS.find((p) => r.with.startsWith(p.name));
  if (!gd && !persona) return null;
  return (
    <div className="ev-by">
      <div className="ev-figure">{persona ? <DeskScene who={persona.id satisfies InterviewerId} crop="close" /> : <TableScene peers={peersOf(r.with)} labels={false} youLit />}</div>
      <div>
        <p className="c-heading">Marked by {persona?.name ?? PEOPLE.moderator.name} (AI)</p>
        <p className="c-small c-muted">{persona?.title ?? "The moderator"}</p>
      </div>
    </div>
  );
}

/** The server draws the PDF; the button is the wait. */
function SavePdf({ id }: { id: string }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const save = async () => {
    setBusy(true);
    setProblem("");
    await downloadReport(id).catch((e: Error) => setProblem(e.message));
    setBusy(false);
  };
  return (
    <>
      <span className="c-progbtn" data-wide="">
        <Button kind="secondary" wide busy={busy} busyLabel="Preparing the PDF" onClick={() => void save()}>Save as PDF</Button>
        <span role="status" className="c-progbtn-note">{busy ? "Preparing the PDF" : ""}</span>
      </span>
      {problem && <ErrorNote>{problem}</ErrorNote>}
    </>
  );
}

export interface ReportViewProps {
  /** Left out while it is on its way: the first sheet lies there with its dots. */
  report?: Report;
  date?: string;
  /** Printed on the sheet: "Specimen". */
  aside?: string;
  /** It was stamped in front of you a moment ago, so the rest of the page follows it in. */
  handed?: boolean;
  /** Beside the sheets. */
  children?: ReactNode;
}

/** The evaluation sheet on its page, with the person who marked it beside it and what to do next. */
export function ReportView({ report, date, aside, handed, children }: ReportViewProps) {
  return (
    <div className="c-stage ev-page" data-handed={handed ? "" : undefined} aria-busy={!report}>
      <aside className="ev-rail" aria-label="Who marked it, and what next">
        {report && <><MarkedBy report={report} /><div className="ev-go">{children}</div></>}
        {!report && <p role="status" className="c-sr">Opening your report</p>}
      </aside>
      <EvaluationSheet report={report} date={date} aside={aside} className="ev-sheets" />
    </div>
  );
}

/** What to do with a report of your own. */
export function Next({ id, report }: { id: string; report: Report }) {
  return (
    <>
      <ButtonLink href={report.kind === "gd" ? "/discussion" : "/interview"} wide>Practise again</ButtonLink>
      <SavePdf id={id} />
      {report.attention.length > 0 && <p className="c-small c-muted">The camera checks ran in your browser. Your video was never uploaded.</p>}
    </>
  );
}
