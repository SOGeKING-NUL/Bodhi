"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { PastSession } from "@/lib/api";
import { DISCUSSION_REPORT, DISCUSSION_SETUP, FIRST_NAME, INTERVIEW_REPORT, INTERVIEW_SETUP, LIVE_SESSION, SESSIONS } from "../_data";
import { AppShell, Button, ButtonLink, DeskScene, EmptyState, ErrorNote, Glide, LabStates, Peg, SessionRow, Skeleton, SkeletonBar, TableScene, useLabState } from "../_ui";
import { useChoices } from "../session/choices";
import "./home.css";

const LAB = "/lab/cabin";
const STATES = ["live", "sessions", "loading", "empty", "error"] as const;
const PAST = SESSIONS.filter((s) => s.status !== "live");
/** The reports you got in this visit, on top of the old ones. */
function useYours(): PastSession[] {
  const { interview: i, discussion: d } = useChoices();
  const yours: PastSession[] = [];
  if (i?.done) yours.push({ id: "yours-interview", kind: "interview", status: "report", score: INTERVIEW_REPORT.overall_score, started_at: i.done, title: `${i.role} at ${i.company}` });
  if (d?.done) yours.push({ id: "yours-gd", kind: "gd", status: "report", score: DISCUSSION_REPORT.overall_score, started_at: d.done, title: d.topic });
  return yours.sort((a, b) => b.started_at.localeCompare(a.started_at));
}

/** Where a row leads: its report, or the note that there is none. */
const reportOf = (s: PastSession) => `${LAB}/report${s.kind === "gd" ? "/gd" : ""}${s.status === "ended" ? "?state=missing" : s.id.startsWith("yours") ? "?state=yours" : ""}`;
const day = new Date(LIVE_SESSION.started_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

function Tile({ href, title, text, children }: { href: string; title: string; text: string; children: ReactNode }) {
  return (
    <Link href={href} className="h-tile c-panel c-hops">
      <span className="h-tile-scene" aria-hidden>{children}</span>
      <span className="h-tile-text">
        <span className="min-w-0 flex-1">
          <span className="c-heading block">{title}</span>
          <span className="c-muted mt-1 block">{text}</span>
        </span>
        <span className="h-tile-go">Set up<ArrowRight aria-hidden /></span>
      </span>
    </Link>
  );
}

export default function Home() {
  const state = useLabState(STATES);
  // "Try again" on the error really tries: it loads, then the sessions arrive.
  const [retry, setRetry] = useState<{ of: string; step: "loading" | "live" } | null>(null);
  const view = retry?.of === state ? retry.step : state;
  const tryAgain = () => {
    setRetry({ of: state, step: "loading" });
    setTimeout(() => setRetry((r) => r && { ...r, step: "live" }), 1400);
  };
  const yours = useYours();
  const known = view === "live" || view === "sessions" || view === "empty";

  return (
    <AppShell>
      <div className="c-stage">
        <Glide className="c-col" style={{ "--w": "960px" } as React.CSSProperties}>
          <h1 className="c-title mt-8 sm:mt-12">{known ? `What shall we practise, ${FIRST_NAME}?` : "What shall we practise?"}</h1>

          <div className="h-live mt-8" data-open={view === "live" ? "" : undefined} inert={view !== "live"}>
              <section className="c-panel c-panel-lamp mb-6 flex flex-wrap items-center gap-x-5 gap-y-4 p-5 sm:px-6">
                <Peg who={INTERVIEW_SETUP.persona} size={48} state="listening" />
                <div className="min-w-0 flex-1 basis-56">
                  <h2 className="c-heading">Pick up where you left off</h2>
                  <p className="c-muted mt-1">{LIVE_SESSION.title}. Interview, {day}.</p>
                </div>
                <ButtonLink href={`${LAB}/session?state=resume`} className="max-sm:w-full">Resume</ButtonLink>
              </section>
          </div>

          <div className="h-tiles">
            <Tile href={`${LAB}/interview`} title="Interview" text="One interviewer, your resume, follow-up questions. 6 or 45 minutes.">
              <DeskScene who={INTERVIEW_SETUP.persona} />
            </Tile>
            <Tile href={`${LAB}/discussion`} title="Group discussion" text="Three other candidates, one topic, a moderator. 5 to 12 minutes.">
              <span className="h-table"><TableScene peers={DISCUSSION_SETUP.peers} labels={false} youLit /></span>
            </Tile>
          </div>

          <h2 className="c-heading mt-16 mb-4">Past sessions</h2>
          {view === "error" ? (
            <ErrorNote action={<Button kind="secondary" size="sm" onClick={tryAgain}>Try again</Button>}>We can&apos;t reach Bodhi. Check your internet connection and try again.</ErrorNote>
          ) : view === "empty" ? (
            <div className="c-panel">
              <EmptyState title="Nothing yet">After each session you get a report here: what worked, what to change, and a stronger version of each answer.</EmptyState>
            </div>
          ) : (
            <Skeleton loading={view === "loading"} skeleton={
              <div className="c-rows c-panel">
                {PAST.map((s) => (
                  <div key={s.id} className="flex h-[72px] items-center gap-4 border-(--edge) px-5 not-first:border-t">
                    <span className="grid flex-1 gap-2.5"><SkeletonBar w="46%" h={16} /><SkeletonBar w="28%" h={12} /></span>
                    <SkeletonBar w={52} h={18} />
                  </div>
                ))}
              </div>
            }>
              <ul className="c-rows c-panel">{[...yours, ...PAST].map((s) => <SessionRow key={s.id} session={s} href={reportOf(s)} />)}</ul>
            </Skeleton>
          )}
        </Glide>
      </div>
      <LabStates states={STATES} />
    </AppShell>
  );
}
