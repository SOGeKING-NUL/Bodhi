"use client";

import { Download } from "lucide-react";
import Link from "next/link";
import { use, useCallback, useEffect, useState, type ReactNode } from "react";
import { Button, buttonClass, Page, Problem } from "@/components/ui";
import { downloadReport, getReport, type Report, type ReportResult } from "@/lib/api";

const POLL_MS = 2500;

export default function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [result, setResult] = useState<ReportResult | null>(null);
  const [error, setError] = useState("");
  const [round, setRound] = useState(0); // bumped to ask again

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined, gone = false, misses = 0;
    const ask = (retry: boolean) => getReport(id, retry).then((r) => {
      if (gone) return;
      misses = 0;
      setResult(r);
      if (r.status === "pending") timer = setTimeout(() => ask(false), POLL_MS);
    }, (e) => {
      if (gone) return;
      if (e.status !== 404 && ++misses < 4) timer = setTimeout(() => ask(false), POLL_MS); // a blip while waiting
      else setError(e.status === 404 ? "There is no report here. The session may not have been finished." : e.message);
    });
    setError("");
    void ask(round > 0);
    return () => { gone = true; clearTimeout(timer); };
  }, [id, round]);

  const again = useCallback(() => { setResult(null); setRound((n) => n + 1); }, []);

  if (error || result?.status === "failed") {
    return (
      <Page>
        <div className="mt-16 space-y-5">
          <Problem>{error || "We couldn't write this report. Your answers are saved, so it is worth trying again."}</Problem>
          <div className="flex gap-3"><Button onClick={again}>Try again</Button><Link href="/home" className={buttonClass("quiet")}>Back to home</Link></div>
        </div>
      </Page>
    );
  }
  if (result?.status !== "ready") {
    return (
      <Page>
        <div className="mt-24 max-w-md" role="status">
          <h1 className="font-serif text-5xl tracking-[-0.02em]">Writing your report</h1>
          <p className="mt-4 text-lg text-bodhi-muted">We are reading through your answers. This usually takes under a minute, and the report will also be on your home page.</p>
          <div className="mt-8 h-1 overflow-hidden rounded-full bg-bodhi-line"><div className="h-full w-1/3 animate-[wait_1.8s_ease-in-out_infinite] rounded-full bg-bodhi-clay" /></div>
        </div>
      </Page>
    );
  }
  return <View id={id} r={result.report} date={result.started_at} />;
}

function View({ id, r, date }: { id: string; r: Report; date: string }) {
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");
  const gd = r.kind === "gd";
  const scores = gd ? r.dimensions?.map((d) => ({ ...d, count: 0 })) : r.rounds;

  const save = async () => {
    setSaving(true);
    setProblem("");
    await downloadReport(id).catch((e) => setProblem(e.message));
    setSaving(false);
  };

  return (
    <Page>
      <p className="mt-6 text-bodhi-muted">
        {[gd ? "Group discussion" : "Interview", new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }), r.minutes != null && (r.minutes < 1 ? "under a minute" : `${r.minutes} min`), r.with && `with ${r.with}`].filter(Boolean).join(", ")}
      </p>
      <h1 className="mt-1 text-2xl font-semibold">{gd ? r.topic : `${r.role} at ${r.company}`}</h1>

      <section className="mt-8 flex flex-col gap-x-10 gap-y-5 sm:flex-row sm:items-center">
        <p className="shrink-0 font-serif text-8xl leading-none tracking-[-0.03em] tabular-nums">
          {r.overall_score != null && Math.round(r.overall_score)}
          <span className="mt-2 block max-w-52 font-sans text-base font-medium tracking-normal text-bodhi-clay-strong">{r.band}{r.overall_score != null && <span className="font-normal text-bodhi-muted">, out of 100</span>}</span>
        </p>
        <div>
          {r.headline && <p className="text-xl font-medium leading-snug">{r.headline}</p>}
          <p className="mt-2 max-w-[65ch] text-bodhi-muted">{r.summary}</p>
        </div>
      </section>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link href={gd ? "/discussion" : "/interview"} className={buttonClass()}>Practise again</Link>
        <Button kind="quiet" busy={saving} onClick={save}><Download className="size-4" aria-hidden />{saving ? "Preparing" : "Save as PDF"}</Button>
      </div>
      {problem && <div className="mt-4"><Problem>{problem}</Problem></div>}

      {r.improvements.length > 0 && <Section title="Change this first"><Points items={r.improvements} numbered /></Section>}
      {r.strengths.length > 0 && <Section title="Keep doing this"><Points items={r.strengths} /></Section>}
      {r.next_steps.length > 0 && (
        <Section title="Practise this week"><ul className="max-w-[68ch] list-disc space-y-2 pl-5 marker:text-bodhi-clay">{r.next_steps.map((s) => <li key={s}>{s}</li>)}</ul></Section>
      )}

      {!!scores?.length && (
        <Section title={gd ? "How you were marked" : "Round by round"}>
          <dl className="space-y-5">
            {scores.map((s) => (
              <div key={s.id} className="grid grid-cols-[1fr_auto] gap-x-4">
                <dt className="font-medium">{s.label}{s.count > 0 && <span className="font-normal text-bodhi-muted"> {s.count} {s.count === 1 ? "answer" : "answers"}</span>}</dt>
                <dd className="tabular-nums">{s.score == null ? "Not scored" : Math.round(s.score)}</dd>
                <dd aria-hidden className="col-span-2 mt-1.5 h-2 overflow-hidden rounded-full bg-bodhi-sunk"><span className="block h-full rounded-full bg-bodhi-clay" style={{ width: `${s.score ?? 0}%` }} /></dd>
                {"note" in s && <dd className="col-span-2 mt-1.5 max-w-[65ch] text-bodhi-muted">{s.note as string}</dd>}
              </div>
            ))}
          </dl>
        </Section>
      )}

      {r.stats && r.stats.times_spoken > 0 && (
        <Section title="Your part in the room">
          <p className="max-w-[65ch]">
            You spoke {times(r.stats.times_spoken)} and had {r.stats.share}% of the words; an even share between four people is 25%.
            {r.stats.entered ? ` You were ${r.stats.entered === 1 ? "the first person to speak" : `speaker number ${r.stats.entered}`}.` : ""}
            {r.stats.cut_ins ? ` You cut in ${times(r.stats.cut_ins)}.` : ""}
            {r.stats.invited ? ` Someone had to invite you in ${times(r.stats.invited)}.` : ""}
            {r.stats.summarised ? " You gave the closing summary." : ""}
          </p>
        </Section>
      )}
      {!!r.missed_points?.length && (
        <Section title="Points nobody raised"><ul className="max-w-[68ch] list-disc space-y-2 pl-5 marker:text-bodhi-clay">{r.missed_points.map((s) => <li key={s}>{s}</li>)}</ul></Section>
      )}

      {!!r.questions?.length && (
        <Section title="Your answers">
          <div className="divide-y divide-bodhi-line border-y border-bodhi-line">
            {r.questions.map((q, i) => (
              <details key={i} className="group">
                <summary className="flex items-baseline gap-4 py-4">
                  <span className="min-w-0 flex-1"><span className="block text-bodhi-muted">{q.label}</span><span className="block font-medium">{q.question}</span></span>
                  <span className="shrink-0 text-lg font-semibold tabular-nums">{Math.round(q.score)}</span>
                </summary>
                <div className="max-w-[68ch] space-y-4 pb-6">
                  <Part title="You said">{q.answer}</Part>
                  <Part title="Feedback">{q.feedback}</Part>
                  {q.stronger_answer && <div className="rounded-xl bg-bodhi-clay-soft px-4 py-3"><Part title="A stronger answer">{q.stronger_answer}</Part></div>}
                </div>
              </details>
            ))}
          </div>
        </Section>
      )}

      {(r.speaking || r.attention.length > 0) && (
        <Section title="How you came across">
          <div className="max-w-[65ch] space-y-3">
            {r.speaking && <p>{r.speaking.wpm ? `You spoke at about ${r.speaking.wpm} words a minute; 110 to 160 is comfortable to follow. ` : ""}Filler words came up {r.speaking.fillers_per_100} times in every 100 words.</p>}
            {r.speaking?.notes.map((n) => <p key={n}>{n}</p>)}
            {r.attention.length > 0 && <ul className="list-disc space-y-1 pl-5 marker:text-bodhi-clay">{r.attention.map((a) => <li key={a.label}>{a.label}: {times(a.count)}</li>)}</ul>}
          </div>
        </Section>
      )}

      {r.transcript.length > 0 && (
        <details className="mt-12 border-t border-bodhi-line pt-5">
          <summary className="w-fit rounded font-medium text-bodhi-clay-strong">Read the full transcript</summary>
          <ol className="mt-5 max-w-[68ch] space-y-4">
            {r.transcript.map((t, i) => (
              <li key={i}>
                <p className="text-bodhi-muted">{{ you: "You", interviewer: r.with.split(",")[0] || "Interviewer", code: "Your code" }[t.who] ?? t.who}</p>
                {t.who === "code" ? <pre className="overflow-x-auto rounded-lg bg-bodhi-sunk px-3 py-2 font-mono text-sm">{t.text}</pre> : <p>{t.text}</p>}
              </li>
            ))}
          </ol>
        </details>
      )}
    </Page>
  );
}

const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section className="mt-12"><h2 className="mb-4 text-xl font-semibold">{title}</h2>{children}</section>;
}

function Points({ items, numbered }: { items: { point: string; detail: string }[]; numbered?: boolean }) {
  const List = numbered ? "ol" : "ul";
  return (
    <List className="max-w-[68ch] space-y-5">
      {items.map((p) => <li key={p.point}><p className="text-lg font-medium leading-snug">{p.point}</p>{p.detail && <p className="mt-1 text-bodhi-muted">{p.detail}</p>}</li>)}
    </List>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return <div><h3 className="font-medium">{title}</h3><p className="mt-0.5 whitespace-pre-line">{children}</p></div>;
}
