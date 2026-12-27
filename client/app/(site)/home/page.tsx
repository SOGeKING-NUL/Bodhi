"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Button, ButtonLink, DeskScene, EmptyState, ErrorNote, Glide, Peg, Skeleton, SkeletonBar, TableScene, type PegId } from "@/components/cabin/ui";
import { Frame } from "@/components/Frame";
import { getMe, getSession, type Me, type PastSession } from "@/lib/api";
import { personaOf } from "@/lib/data";
import "./home.css";

const KIND = { interview: "Interview", gd: "Group discussion" };
const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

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

/** The session still open, and who it was with. */
function Resume({ session }: { session: PastSession }) {
  const [who, setWho] = useState<PegId | null>(session.kind === "gd" ? "moderator" : null);
  useEffect(() => {
    if (session.kind === "interview") getSession(session.id).then((s) => setWho(personaOf(s.setup.persona).id), () => {}); // the way back in works without a face
  }, [session.id, session.kind]);
  return (
    <section className="c-panel c-panel-lamp mb-6 flex flex-wrap items-center gap-x-5 gap-y-4 p-5 sm:px-6">
      <span className="h-host">{who && <Peg who={who} size={48} state="listening" />}</span>
      <div className="min-w-0 flex-1 basis-56">
        <h2 className="c-heading">Pick up where you left off</h2>
        <p className="c-muted mt-1">{session.title}. {KIND[session.kind]}, {day(session.started_at)}.</p>
      </div>
      <ButtonLink href={`/session/${session.id}`} className="max-sm:w-full">Resume</ButtonLink>
    </section>
  );
}

function Row({ session: { id, kind, title, status, score, started_at } }: { session: PastSession }) {
  const row = (
    <>
      <span className="c-row-main">
        <span className="c-row-title">{title}</span>
        <span className="c-small c-faint">{KIND[kind]}, {day(started_at)}</span>
      </span>
      {status === "live" ? <span className="c-row-live">Resume</span>
        : status === "ended" ? <span className="c-small c-faint">Not finished</span>
        : score == null ? <span className="c-small c-muted">Report</span>
        : <span className="c-row-score"><span aria-hidden>{Math.round(score)}<small>/100</small></span><span className="c-sr">{Math.round(score)} out of 100</span></span>}
    </>
  );
  return <li>{status === "ended" ? <div className="c-row h-still">{row}</div> : <Link href={`/${status === "live" ? "session" : "report"}/${id}`} className="c-row">{row}</Link>}</li>;
}

const Waiting = () => (
  <div className="c-rows c-panel">
    {[46, 38, 52].map((w) => (
      <div key={w} className="flex h-[72px] items-center gap-4 border-(--edge) px-5 not-first:border-t">
        <span className="grid flex-1 gap-2.5"><SkeletonBar w={`${w}%`} h={16} /><SkeletonBar w="28%" h={12} /></span>
        <SkeletonBar w={52} h={18} />
      </div>
    ))}
  </div>
);

export default function Home() {
  const [me, setMe] = useState<(Me & { sessions: PastSession[] }) | null>(null);
  const [error, setError] = useState("");
  const load = () => { setError(""); getMe().then(setMe, (e: Error) => setError(e.message)); };
  useEffect(load, []);

  const name = me?.full_name.split(" ")[0];
  const live = me?.sessions.find((s) => s.status === "live");
  const past = me?.sessions.filter((s) => s !== live) ?? [];

  return (
    <Frame>
      <div className="c-stage">
        <Glide className="c-col" style={{ "--w": "960px" } as CSSProperties}>
          <h1 className="c-title mt-8 mb-8 sm:mt-12">{name ? `What shall we practise, ${name}?` : "What shall we practise?"}</h1>

          <div className="h-live" data-open={live ? "" : undefined} inert={!live}>{live && <Resume key={live.id} session={live} />}</div>

          <div className="h-tiles">
            <Tile href="/interview" title="Interview" text="One interviewer, your resume, follow-up questions. 6 or 45 minutes.">
              <DeskScene who="priya" />
            </Tile>
            <Tile href="/discussion" title="Group discussion" text="Three other candidates, one topic, a moderator. 5 to 12 minutes.">
              <span className="h-table"><TableScene peers={["kabir", "meera", "aarav"]} labels={false} youLit /></span>
            </Tile>
          </div>

          <h2 className="c-heading mt-16 mb-4">Past sessions</h2>
          {error ? (
            <ErrorNote action={<Button kind="secondary" size="sm" onClick={load}>Try again</Button>}>{error}</ErrorNote>
          ) : (
            <Skeleton loading={!me} skeleton={<Waiting />}>
              {past.length > 0
                ? <ul className="c-rows c-panel">{past.map((s) => <Row key={s.id} session={s} />)}</ul>
                : <div className="c-panel"><EmptyState title="Nothing yet">After each session you get a report here: what worked, what to change, and a stronger version of each answer.</EmptyState></div>}
            </Skeleton>
          )}
        </Glide>
      </div>
    </Frame>
  );
}
