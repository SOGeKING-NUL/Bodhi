"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { EXPERIENCE, PERSONAS } from "@/lib/data";
import { GD_ROOM, ME, SESSIONS } from "../_data";
import { AppShell, Button, Label, LabStates, Leaders, Ledger, LedgerRow, Remark, Seal, SectionBar, Sheet, Stamp, useLabName, useLabState } from "../_ui";
import { Particular, Particulars } from "./_Particular";

const STATES = ["live", "idle", "loading", "empty", "error"] as const;
const LAB = "/lab/admit";
const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

/** One of the two forms, lying on the desk with its head showing. */
function FormSheet({ letter, hi, paper, aside, text, people, room }: { letter: "A" | "B"; hi: string; paper: string; aside: string; text: string; people: string; room: ReactNode }) {
  return (
    <Sheet size="narrow" as="article" className="flex max-w-none flex-col" aria-labelledby={`form-${letter}`}>
      <div className="flex items-end justify-between gap-4">
        <h2 id={`form-${letter}`} className="sheet-title text-[3.25rem]">Form {letter}</h2>
        <p className="sheet-title-hi pb-0.5" lang="hi">{hi}</p>
      </div>
      <SectionBar as="div" aside={aside} className="mt-4">{paper}</SectionBar>
      <p className="mt-5">{text}</p>
      <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 border-y border-[var(--form-rule)] py-3">
        <Label className="mr-1 w-full sm:w-auto">{people}</Label>
        {room}
      </div>
      <p className="mt-8 flex flex-1 items-end">
        <Button variant="secondary" href={`${LAB}/${letter === "A" ? "interview" : "discussion"}`}>Fill in form {letter}</Button>
      </p>
    </Sheet>
  );
}

export default function Home() {
  const router = useRouter();
  const path = usePathname();
  const asked = useLabState(STATES);
  const [retrying, setRetrying] = useState(false);
  const state = retrying ? "loading" : asked;

  // "Try again" really tries: the register goes back to its leaders, then the entries are typed in.
  useEffect(() => {
    if (!retrying) return;
    const timer = setTimeout(() => { setRetrying(false); router.replace(path, { scroll: false }); }, 1600);
    return () => clearTimeout(timer);
  }, [retrying, router, path]);

  const name = useLabName() || ME.full_name;
  const known = state !== "loading" && state !== "error";
  const live = state === "live" ? SESSIONS.find((s) => s.status === "live") : undefined;
  const rows = state === "empty" ? [] : state === "idle" ? SESSIONS.filter((s) => s.status !== "live") : SESSIONS;

  return (
    <AppShell>
      <Sheet className="mt-6 md:mt-4">
        {live && (
          <Sheet tone="slip-paper" size="slip" as="aside" clipped tilt={1.5} aria-label="Session in progress" className="-mt-9 mb-7 ml-auto mr-0 [&>.sheet\_\_clip]:left-auto [&>.sheet\_\_clip]:right-4 md:absolute md:-top-6 md:right-12 md:m-0 md:w-[19.5rem]">
            <Label>Pick up where you left off</Label>
            <p className="small mt-2">You have a session in progress:</p>
            <p className="typed">{live.title}</p>
            <p className="mt-3"><Button size="sm" href={`${LAB}/session`}>Resume</Button></p>
          </Sheet>
        )}
        <div className="flex items-start justify-between gap-6">
          <div className="min-w-0">
            <Label hi="परीक्षार्थी की फ़ाइल">Candidate&apos;s file</Label>
            <h1 className="heading mt-3 text-[clamp(2rem,8vw,2.75rem)] leading-[1.05] md:max-w-[14ch] lg:max-w-none">
              What shall we practise, <Leaders loading={!known} width={known ? "0px" : "5ch"}>{name.split(" ")[0]}</Leaders>?
            </h1>
          </div>
          {!live && <Stamp tilt={-7} className="mt-1 max-sm:hidden">Practice</Stamp>}
        </div>
        <Particulars className="mt-8 grid-cols-2 md:grid-cols-[1.2fr_.8fr_1.7fr_.7fr]">
          <Particular label="Name" known={known}><span className="typed--pen">{name}</span></Particular>
          <Particular label="Experience" known={known}>{EXPERIENCE.find((e) => e.value === ME.experience)?.label}</Particular>
          <Particular label="Resume on file" known={known} className="col-span-2 md:col-span-1">{state === "empty" ? "none yet" : ME.resume?.file_name}</Particular>
          <Particular label="Attempts" known={known} className="col-span-2 md:col-span-1">{rows.length ? String(rows.length).padStart(2, "0") : "nil"}</Particular>
        </Particulars>
      </Sheet>

      <div className="mx-auto grid w-full max-w-[1000px] gap-8 md:grid-cols-2">
        <FormSheet letter="A" hi="प्रपत्र क" paper="Interview" aside="One to one" text="One interviewer, your resume, follow-up questions. 6 or 45 minutes." people="The panel (AI)"
          room={PERSONAS.map((p) => <Seal key={p.id} name={p.name} size={40} alt={p.name} />)} />
        <FormSheet letter="B" hi="प्रपत्र ख" paper="Group discussion" aside="Five seats" text="Three other candidates, one topic, a moderator. 5 to 12 minutes." people="The room (AI)"
          room={<>
            <Seal name="Moderator" initials="M" size={40} alt="The moderator" />
            {GD_ROOM.seats.map((s) => <Seal key={s.id} name={s.name} plain size={40} alt={s.name} />)}
            <Seal name="You" empty size={40} alt="Your seat" />
          </>} />
      </div>

      <Sheet punched aria-labelledby="register">
        <SectionBar aside={known && rows.length > 0 ? `${rows.length} entries` : undefined}><span id="register"><span lang="hi">प्रयास पंजी</span> / Register of attempts</span></SectionBar>
        <div className="mt-6" aria-busy={state === "loading"}>
          {state === "error" ? (
            <div className="flex flex-wrap items-center gap-x-8 gap-y-2 py-4" role="alert">
              <Remark wrong>We can&apos;t reach Bodhi. Check your internet connection.</Remark>
              <Button variant="secondary" size="sm" onClick={() => setRetrying(true)}>Try again</Button>
            </div>
          ) : rows.length === 0 ? (
            <p className="py-2">Nothing yet. After each session you get a report here: what worked, what to change, and a stronger version of each answer.</p>
          ) : (
            <>
              <Ledger>
                {rows.map((s, i) => (
                  <LedgerRow key={s.id} serial={rows.length - i} loading={state === "loading"} date={day(s.started_at)} paper={s.kind === "gd" ? "B" : "A"} title={s.title} marks={s.score} status={s.status}
                    href={s.status === "report" ? `${LAB}/report${s.kind === "gd" ? "/gd" : ""}` : s.status === "live" ? `${LAB}/session` : undefined} />
                ))}
              </Ledger>
              <p className="small muted mt-4">Paper A is an interview, paper B a group discussion. Marks are out of 100.</p>
            </>
          )}
        </div>
      </Sheet>
      <LabStates states={STATES} />
    </AppShell>
  );
}
