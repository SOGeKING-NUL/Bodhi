"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { PersonOrb, Page, Problem, Button, buttonClass } from "@/components/ui";
import { getMe, type Me, type PastSession } from "@/lib/api";
import { PEER_HUE, PERSONAS } from "@/lib/data";

const when = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export default function Home() {
  const [me, setMe] = useState<(Me & { sessions: PastSession[] }) | null>(null);
  const [error, setError] = useState("");
  const load = () => { setError(""); getMe().then(setMe, (e) => setError(e.message)); };
  useEffect(load, []);

  const name = me?.full_name.split(" ")[0];
  const live = me?.sessions.find((s) => s.status === "live");
  const past = me?.sessions.filter((s) => s !== live) ?? [];

  return (
    <Page>
      <h1 className="mt-8 font-serif text-5xl tracking-[-0.02em] sm:mt-12">{name ? `What shall we practise, ${name}?` : "What shall we practise?"}</h1>

      {live && (
        <Link href={`/session/${live.id}`} className="mt-8 flex items-center justify-between gap-4 rounded-2xl bg-bodhi-clay-soft px-5 py-4 transition-colors hover:bg-[#f4dccd]">
          <span className="min-w-0">
            <span className="block font-medium">Pick up where you left off</span>
            <span className="block truncate text-bodhi-muted">{live.title}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1.5 font-medium text-bodhi-clay-strong">Resume <ArrowRight className="size-4" aria-hidden /></span>
        </Link>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Start href="/interview" title="Interview" text="One interviewer, your resume, follow-up questions. 6 or 45 minutes.">
          <PersonOrb hue={PERSONAS[0].hue} className="size-24 transition-transform duration-300 ease-out-soft group-hover:scale-105" />
        </Start>
        <Start href="/discussion" title="Group discussion" text="Three other candidates, one topic, a moderator. 5 to 12 minutes.">
          <span className="flex -space-x-3 transition-[column-gap] duration-300">
            {["kabir", "meera", "aarav"].map((k) => <PersonOrb key={k} hue={PEER_HUE[k]} className="size-16 ring-4 ring-bodhi-surface" />)}
            <span className="grid size-16 place-items-center rounded-full border-2 border-dashed border-bodhi-clay bg-bodhi-surface pt-1 font-medium text-bodhi-clay-strong ring-4 ring-bodhi-surface">You</span>
          </span>
        </Start>
      </div>

      <h2 className="mt-14 text-xl font-semibold">Past sessions</h2>
      {error ? (
        <div className="mt-4 flex flex-wrap items-center gap-3"><Problem>{error}</Problem><Button kind="quiet" onClick={load}>Try again</Button></div>
      ) : !me ? (
        <div className="mt-4 space-y-3" aria-label="Loading">{[0, 1, 2].map((i) => <div key={i} className="h-14 animate-pulse rounded-xl bg-bodhi-sunk" />)}</div>
      ) : past.length === 0 ? (
        <p className="mt-3 max-w-[60ch] text-bodhi-muted">Nothing yet. After each session you get a report here: what worked, what to change, and a stronger version of each answer.</p>
      ) : (
        <ul className="mt-3 divide-y divide-bodhi-line border-y border-bodhi-line">
          {past.map((s) => {
            const row = (
              <>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{s.title}</span>
                  <span className="block text-bodhi-muted">{s.kind === "gd" ? "Group discussion" : "Interview"}, {when(s.started_at)}</span>
                </span>
                <span className="shrink-0 text-right tabular-nums">
                  {s.status === "ended" ? <span className="text-bodhi-muted">Not finished</span> : s.score != null ? <span className="text-lg font-semibold">{Math.round(s.score)}<span className="text-base font-normal text-bodhi-muted"> / 100</span></span> : <span className="text-bodhi-muted">Report</span>}
                </span>
              </>
            );
            return (
              <li key={s.id}>
                {s.status === "report"
                  ? <Link href={`/report/${s.id}`} className="-mx-3 flex items-center gap-4 rounded-xl px-3 py-3.5 transition-colors hover:bg-bodhi-sunk/60">{row}</Link>
                  : <div className="flex items-center gap-4 py-3.5">{row}</div>}
              </li>
            );
          })}
        </ul>
      )}
    </Page>
  );
}

function Start({ href, title, text, children }: { href: string; title: string; text: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="group flex flex-col rounded-2xl border border-bodhi-line bg-bodhi-surface p-6 transition-colors hover:border-bodhi-clay">
      <span className="flex h-28 items-center">{children}</span>
      <span className="mt-5 text-2xl font-semibold">{title}</span>
      <span className="mt-1 text-bodhi-muted">{text}</span>
      <span className={buttonClass("quiet", "mt-6 self-start group-hover:border-bodhi-clay-strong group-hover:text-bodhi-clay-strong")}>Set up <ArrowRight className="size-4" aria-hidden /></span>
    </Link>
  );
}
