"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import type { Report } from "@/lib/api";
import { AppShell, Button, cx, LabStates, Leaders, Marks, Progress, Remark, SectionBar, Sheet, Stamp, useLabName, useLabState } from "../_ui";
import { Particular, Particulars } from "../home/_Particular";
import { Sheets } from "./_Sheets";
import "../interview/setup.css";
import "./report.css";

const STATES = ["ready", "writing", "failed", "missing"] as const;
const LAB = "/lab/admit";

export function Evaluation({ report, date }: { report: Report; date: string }) {
  const state = useLabState(STATES);
  const router = useRouter();
  const path = usePathname();
  const name = useLabName() || report.name;
  const r = { ...report, name };

  // The examiner finishes: the same sheet stays in place and the entries are typed over its leaders.
  useEffect(() => {
    if (state !== "writing") return;
    const timer = setTimeout(() => router.replace(path, { scroll: false }), 8000);
    return () => clearTimeout(timer);
  }, [state, router, path]);

  return (
    <AppShell>
      {state === "failed" || state === "missing" ? <NoReport failed={state === "failed"} onRetry={() => router.replace(`${path}?state=writing`)} /> : <Cover r={r} date={date} writing={state === "writing"} />}
      {state === "ready" && <Sheets r={r} />}
      <LabStates states={STATES} />
    </AppShell>
  );
}

function Title() {
  return <div><h1 className="sheet-title">Evaluation sheet</h1><p className="sheet-title-hi mt-2" lang="hi">मूल्यांकन पत्रक</p></div>;
}

function Cover({ r, date, writing }: { r: Report; date: string; writing: boolean }) {
  const gd = r.kind === "gd";
  return (
    <Sheet aria-busy={writing}>
      <Title />
      <SectionBar as="div" aside="Practice" className="mt-6 md:mt-8">{gd ? "Paper B: Group discussion" : "Paper A: Interview"}</SectionBar>
      <Particulars className="grid-cols-2 border-t-0 md:grid-cols-6">
        <Particular label="Candidate" known={!writing} className="col-span-2"><span className="typed--pen">{r.name}</span></Particular>
        <Particular label={gd ? "Topic" : "Post"} known={!writing} className="col-span-2 md:col-span-4">{gd ? r.topic : `${r.role} at ${r.company}`}</Particular>
        <Particular label={gd ? "The room (AI)" : "Panel member (AI)"} known={!writing} className="col-span-2 md:col-span-3">{r.with}</Particular>
        <Particular label="Date" known={!writing} className="md:col-span-2">{new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</Particular>
        <Particular label="Duration" known={!writing}>{r.minutes} min</Particular>
      </Particulars>

      <div className="mt-10 grid gap-x-10 gap-y-6 md:grid-cols-[11.5rem_minmax(0,1fr)]" role="status">
        <div className={cx("flex items-center gap-x-8 md:flex-col md:items-start md:gap-y-5", writing && "max-md:hidden")}>
          {writing ? <Leaders loading width="8rem" /> : <><Marks value={r.overall_score ?? 0} draw /><Stamp tilt={-5} land>{r.band}</Stamp></>}
        </div>
        {writing ? (
          <div>
            <h2 className="heading text-[1.75rem]">Writing your report</h2>
            <p className="mt-3">We are reading through your answers. This usually takes under a minute, and the report will also be on your home page.</p>
            <div className="mt-6 grid max-w-[36rem] gap-2" aria-hidden>{[0, 1, 2].map((n) => <Leaders key={n} loading block />)}</div>
            <p className="mt-6"><Button variant="quiet" href={`${LAB}/home`}>Back to home</Button></p>
          </div>
        ) : (
          <div>
            <h2 className="heading text-[1.75rem] text-balance">{r.headline}</h2>
            <p className="mt-3">{r.summary}</p>
            <div className="no-print mt-7 flex flex-wrap gap-4 max-sm:[&>*]:w-full">
              <Button href={`${LAB}/${gd ? "discussion" : "interview"}`}>Practise again</Button>
              {/* the lab has no server to make the file, so the browser's own "Save as PDF" stands in */}
              <Progress variant="secondary" busyLabel="Making your copy" duration={1400} onDone={() => setTimeout(() => print(), 350)}>Save as PDF</Progress>
            </div>
          </div>
        )}
      </div>
    </Sheet>
  );
}

function NoReport({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  return (
    <Sheet>
      <Title />
      <SectionBar as="div" aside="Practice" className="mt-6 md:mt-8">{failed ? "Not marked yet" : "No such paper"}</SectionBar>
      <div className="mt-10" role="alert">
        <Remark wrong className="max-w-[34ch] text-2xl">{failed ? "We couldn't write this report." : "There is no report here."}</Remark>
        <p className="mt-4">{failed ? "Your answers are saved, so it is worth trying again." : "The session may not have been finished."}</p>
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
        {failed && <Button onClick={onRetry}>Try again</Button>}
        <Button variant={failed ? "quiet" : "primary"} href={`${LAB}/home`}>Back to home</Button>
      </div>
    </Sheet>
  );
}
