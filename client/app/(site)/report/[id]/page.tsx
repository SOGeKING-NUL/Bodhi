"use client";

import { use, useCallback, useEffect, useState } from "react";
import { Button, ButtonLink, PEOPLE } from "@/components/cabin/ui";
import { Frame } from "@/components/Frame";
import { AtDesk, Words } from "@/components/report/AtDesk";
import { Cover } from "@/components/report/EvaluationSheet";
import { PRESS_MS } from "@/components/report/Press";
import { Next, ReportView } from "@/components/report/ReportView";
import { morph, reducedMotion } from "@/components/screen";
import { getReport, getSession, type ReportResult, type SessionInfo } from "@/lib/api";
import { personaOf } from "@/lib/data";

const POLL_MS = 2500;
/** Long enough to read the band before the sheet is lifted. */
const LOOK_MS = 700;

/** Asks for the report until it is there, and forgives a few blips while waiting. */
function useReport(id: string) {
  const [result, setResult] = useState<ReportResult | null>(null);
  const [problem, setProblem] = useState<{ status: number; message: string } | null>(null);
  const [round, setRound] = useState(0); // bumped to ask again

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined, gone = false, misses = 0;
    const ask = (retry: boolean) => getReport(id, retry).then((r) => {
      if (gone) return;
      misses = 0;
      setResult(r);
      if (r.status === "pending") timer = setTimeout(() => ask(false), POLL_MS);
    }, (e: { status: number; message: string }) => {
      if (gone) return;
      if (e.status !== 404 && ++misses < 4) timer = setTimeout(() => ask(false), POLL_MS);
      else setProblem(e);
    });
    void ask(round > 0);
    return () => { gone = true; clearTimeout(timer); };
  }, [id, round]);

  const again = useCallback(() => { setResult(null); setProblem(null); setRound((n) => n + 1); }, []);
  return { result, problem, again };
}

/** Who and what the report is about, asked for only when there is no report to say so. Null when that fails too. */
function useSession(id: string, wanted: boolean) {
  const [info, setInfo] = useState<SessionInfo | null>();
  useEffect(() => {
    if (!wanted) return;
    let gone = false;
    getSession(id).then((s) => { if (!gone) setInfo(s); }, () => { if (!gone) setInfo(null); });
    return () => { gone = true; };
  }, [id, wanted]);
  return info;
}

const HOME = <ButtonLink href="/home" kind="secondary">Back to home</ButtonLink>;

export default function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { result, problem, again } = useReport(id);
  const pending = result?.status === "pending", failed = result?.status === "failed";
  const [waited, setWaited] = useState(false); // you were here while it was written, so you see it stamped
  if (pending && !waited) setWaited(true);
  const [handed, setHanded] = useState(false);
  const info = useSession(id, pending || failed);

  const ready = result?.status === "ready" ? result : null;
  const stamping = !!ready && waited && !handed && !reducedMotion();
  useEffect(() => {
    if (!stamping) return;
    const t = setTimeout(() => morph(() => { setHanded(true); scrollTo(0, 0); }), PRESS_MS + LOOK_MS);
    return () => clearTimeout(t);
  }, [stamping]);

  if (problem) {
    return (
      <Frame>
        <AtDesk>
          {problem.status === 404
            ? <Words role="alert" title="There is no report here" text="The session may not have been finished.">{HOME}</Words>
            : <Words role="alert" title="We couldn't open this report" text={problem.message}><Button onClick={again}>Try again</Button>{HOME}</Words>}
        </AtDesk>
      </Frame>
    );
  }
  if (ready && !stamping) {
    return <Frame><ReportView report={ready.report} date={ready.started_at} handed={waited}><Next id={id} report={ready.report} /></ReportView></Frame>;
  }
  // The first answer usually is the report, so until we hear otherwise its first sheet is already lying there.
  if (info === undefined && !stamping) return <Frame><ReportView /></Frame>;

  const gd = info?.kind === "gd", persona = info ? personaOf(info.setup.persona) : undefined;
  const who = !info ? undefined : gd ? "table" : persona?.id;
  const about = ready?.report ?? (info && { kind: info.kind, ...info.setup, minutes: undefined, with: gd || !persona ? undefined : `${persona.name}, ${persona.title}` });
  const marker = gd ? "the moderator" : persona && PEOPLE[persona.id].first;
  return (
    <Frame>
      <AtDesk who={who} state={failed || stamping ? "idle" : "thinking"} stamping={stamping}
        sheet={who && <Cover report={about ?? undefined} date={ready?.started_at} state={stamping ? "marked" : failed ? "blank" : "writing"} />}>
        {failed ? (
          <Words role="alert" title="We couldn't write this report" text="Your answers are saved, so it is worth trying again."><Button onClick={again}>Try again</Button>{HOME}</Words>
        ) : stamping ? (
          <Words role="status" title="Your report is ready" text={marker ? `Marked and stamped by ${marker}.` : "Marked and stamped."} />
        ) : (
          <Words role="status" title="Writing your report" text="We are reading through your answers. This usually takes under a minute, and the report will also be on your home page." />
        )}
      </AtDesk>
    </Frame>
  );
}
