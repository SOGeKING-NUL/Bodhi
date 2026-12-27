import { Fragment, type ReactNode } from "react";
import type { Report } from "@/lib/api";
import { Fold } from "./Fold";
import { Tally, Tick } from "./pen";
import { Label, SectionBar, Sheet } from "./sheet";
import { Booklet, CriteriaTable, PaceRuler, Share } from "./tables";

const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);
const ORDER = ["", "First", "Second", "Third", "Fourth"];

/** One sheet of the evaluation, with its place in the set printed on the bar. */
function Page({ title, at, of, children }: { title: string; at: number; of: number; children: ReactNode }) {
  return (
    <Sheet aria-label={title}>
      <SectionBar aside={`Sheet ${at} of ${of}`}>{title}</SectionBar>
      {children}
    </Sheet>
  );
}

function Remarks({ r }: { r: Report }) {
  const both = r.strengths.length > 0 && r.next_steps.length > 0;
  return (
    <>
      {r.improvements.length > 0 && (
        <ol className="mt-8 grid gap-7">
          {r.improvements.map((p) => (
            <li key={p.point}><h3 className="heading marked">{p.point}</h3>{p.detail && <p className="mt-2.5">{p.detail}</p>}</li>
          ))}
        </ol>
      )}
      {(r.strengths.length > 0 || r.next_steps.length > 0) && (
        <div className={`${r.improvements.length ? "mt-12" : "mt-8"} grid gap-x-12 gap-y-10 ${both ? "md:grid-cols-2" : ""}`}>
          {r.strengths.length > 0 && (
            <section>
              <h2 className="heading border-b border-[var(--form)] pb-2">Keep doing this</h2>
              <ul className="mt-5 grid gap-5">
                {r.strengths.map((p) => (
                  <li key={p.point} className="grid grid-cols-[auto_1fr] gap-x-3"><Tick ink="marker" size={22} /><div><h3 className="font-[650] leading-snug">{p.point}</h3>{p.detail && <p className="mt-1 text-[var(--print-2)]">{p.detail}</p>}</div></li>
                ))}
              </ul>
            </section>
          )}
          {r.next_steps.length > 0 && (
            <section>
              <h2 className="heading border-b border-[var(--form)] pb-2">Practise this week</h2>
              <ol className="mt-5 grid gap-5">
                {r.next_steps.map((s, i) => (
                  <li key={s} className="grid grid-cols-[1.375rem_1fr] gap-x-3"><span className="text-lg font-[750] leading-snug text-[var(--form)] [font-stretch:70%]" aria-hidden>{i + 1}.</span><p>{s}</p></li>
                ))}
              </ol>
            </section>
          )}
        </div>
      )}
    </>
  );
}

function Marking({ r }: { r: Report }) {
  const marked = !!r.dimensions?.length;
  return (
    <>
      {marked && <CriteriaTable className="mt-6" caption="How you were marked" rows={(r.dimensions ?? []).map((d) => ({ label: d.label, marks: d.score, note: d.note }))} />}
      {!!r.rounds?.length && <section className={marked ? "mt-12" : "mt-8"}><h2 className="heading mb-4">Round by round</h2><Booklet rounds={r.rounds} overall={r.overall_score} /></section>}
    </>
  );
}

/** The interviewer strikes out a filler word that opens an answer. */
function Spoken({ text }: { text: string }) {
  const filler = /^(Basically|Actually|Matlab),? /.exec(text)?.[0].trim();
  return <p className="typed mt-3 whitespace-pre-wrap [overflow-wrap:anywhere]">{filler && <><s className="struck">{filler}</s>{" "}</>}{filler ? text.slice(filler.length + 1) : text}</p>;
}

function Answers({ r }: { r: Report }) {
  return (
    <ol>
      {r.questions?.map((q, i) => (
        <li key={i} className="border-b border-[var(--form-rule)] py-8 last:border-0 last:pb-0">
          <div className="grid gap-x-10 gap-y-5 md:grid-cols-[minmax(0,1fr)_14.5rem] md:grid-rows-[auto_1fr]">
            <div className="min-w-0">
              <Label no={i + 1}>{q.label}</Label>
              <h3 className="heading mt-1.5 text-xl">{q.question}</h3>
              {q.answer && <Spoken text={q.answer} />}
            </div>
            <div className="md:col-start-2 md:row-span-2 md:row-start-1 md:pt-3">
              <p><span className="redmark">{Math.round(q.score)}</span> <span className="small muted">/ 100</span></p>
              {q.feedback && <p className="hand hand--marker mt-2 text-lg">{q.feedback}</p>}
            </div>
            {q.stronger_answer && (
              <Sheet tone="copy" size="slip" as="div" stapled tilt={i % 2 ? -0.3 : 0.4} className="m-0 max-w-none self-start px-4 py-1 md:px-5">
                <Fold open={i === 0} title={<span className="label"><span className="sr">Question {i + 1}: </span>A stronger answer</span>}><p className="pb-4 pt-1">{q.stronger_answer}</p></Fold>
              </Sheet>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

function Manner({ r }: { r: Report }) {
  return (
    <div className="form">
      {r.speaking?.wpm != null && (
        <div className="form-row">
          <Label>Speaking pace</Label>
          <div className="pt-2.5"><p>About {r.speaking.wpm} words a minute. 110 to 160 is comfortable to follow.</p><PaceRuler wpm={r.speaking.wpm} className="mt-2" /></div>
        </div>
      )}
      {r.speaking && (
        <div className="form-row">
          <Label>Filler words</Label>
          <div className="pt-2.5">
            <p>About {Math.round(r.speaking.fillers_per_100)} in every 100 words.</p>
            {r.speaking.notes.map((n) => <p key={n} className="hand hand--marker mt-2 max-w-[44ch] rotate-[-1deg]">{n}</p>)}
          </div>
        </div>
      )}
      {r.attention.length > 0 && (
        <div className="form-row">
          <Label>Screen and camera</Label>
          <ul className="pt-2.5">{r.attention.map((a) => <li key={a.label} className="flex items-center justify-between gap-4 py-1.5 leading-snug first:pt-0"><span>{a.label}</span><Tally count={a.count} label={times(a.count)} /></li>)}</ul>
        </div>
      )}
    </div>
  );
}

function Part({ stats }: { stats: NonNullable<Report["stats"]> }) {
  type Row = [label: string, value: ReactNode, note: string];
  const spoke: Row = ["Times you spoke", <Tally key="t" count={stats.times_spoken} label={times(stats.times_spoken)} />, stats.times_spoken ? `You spoke ${times(stats.times_spoken)}.` : "You did not speak."];
  // Nobody has to be told that they had to be asked, unless they had to be.
  const invited: Row[] = stats.invited ? [["Invited in", <Tally key="i" count={stats.invited} label={times(stats.invited)} />, `Someone had to invite you in ${times(stats.invited)}.`]] : [];
  // For someone who never spoke the other rows would only say so again.
  const rows: Row[] = !stats.times_spoken ? [spoke, ...invited] : [
    spoke,
    ["Share of the talking", <span key="s" className="typed whitespace-nowrap">{stats.share}%</span>, "An even share between four people is 25%, marked on the strip."],
    ["When you came in", <span key="e" className="typed">{stats.entered ? ORDER[stats.entered] ?? `No. ${stats.entered}` : "Never"}</span>, stats.entered === 1 ? "You went first." : "You did not go first."],
    ...invited,
    ["Cut-ins", <Tally key="c" count={stats.cut_ins} label={times(stats.cut_ins)} />, stats.cut_ins ? "You came in while someone else was talking." : "You let everyone finish."],
    ["Summed up", stats.summarised ? <Tick key="y" ink="marker" size={24} title="Yes" /> : <span key="y" className="typed">No</span>, stats.summarised ? "You gave the closing summary." : "Somebody else closed the discussion."],
  ];
  return (
    <div className="form">
      {rows.map(([label, value, note]) => (
        <div key={label} className="form-row">
          <Label>{label}</Label>
          <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-x-4 pt-2">
            <span>{value}</span>
            {label.startsWith("Share")
              ? <span><Share percent={stats.share} /><span className="small muted mt-1.5 block">{note}</span></span>
              : <span className="small muted">{note}</span>}
          </div>
        </div>
      ))}
    </div>
  );
}

function Missed({ points }: { points: string[] }) {
  return (
    <section className="mt-12">
      <h2 className="heading border-b border-[var(--form)] pb-2">Points nobody raised</h2>
      <ul className="mt-5 grid gap-4">
        {points.map((p) => <li key={p} className="grid grid-cols-[1.375rem_1fr] items-start gap-x-3"><span className="redmark mt-0.5 text-[1.75rem]" aria-hidden>?</span><p className="pt-0.5">{p}</p></li>)}
      </ul>
    </section>
  );
}

function Transcript({ r }: { r: Report }) {
  const who = (id: string) => ({ you: r.name, interviewer: r.with.split(",")[0], code: "Rough work" })[id] ?? id;
  return (
    <Fold cue={["Read it", "Fold it away"]} title={<span className="heading">Annexure: the full transcript</span>}>
      <ol className="mt-4 border-t border-[var(--form)]">
        {r.transcript.map((t, i) => (
          <li key={i} className="grid gap-x-6 gap-y-1 border-b border-[var(--form-rule)] py-3.5 last:border-0 md:grid-cols-[10.5rem_minmax(0,1fr)]">
            <Label className="pt-1">{who(t.who)}</Label>
            {t.who === "code"
              ? <pre className="squared typed overflow-x-auto p-3 text-[.9375rem]" tabIndex={0} aria-label="Your code">{t.text}</pre>
              : <p className="typed">{t.text}</p>}
          </li>
        ))}
      </ol>
    </Fold>
  );
}

/** Everything after the cover. An interview and a group discussion share the frame and differ in the middle.
    A real report may arrive with any of it missing: a sheet with nothing to show is left out, and the ones that are there are counted. */
export function Sheets({ r }: { r: Report }) {
  const all: [title: string, shown: boolean, body: ReactNode][] = [
    [r.improvements.length ? "Change this first" : "Remarks", r.improvements.length + r.strengths.length + r.next_steps.length > 0, <Remarks key="r" r={r} />],
    ["How you were marked", !!r.dimensions?.length || !!r.rounds?.length, <Marking key="m" r={r} />],
    ["Your part in the room", !!r.stats || !!r.missed_points?.length, <Fragment key="p">{r.stats && <Part stats={r.stats} />}{!!r.missed_points?.length && <Missed points={r.missed_points} />}</Fragment>],
    ["Your answers", !!r.questions?.length, <Answers key="a" r={r} />],
    ["How you came across", !!r.speaking || r.attention.length > 0, <Manner key="c" r={r} />],
  ];
  const pages = all.filter(([, shown]) => shown);
  return (
    <>
      {pages.map(([title, , body], i) => <Page key={title} title={title} at={i + 2} of={pages.length + 1}>{body}</Page>)}
      {r.transcript.length > 0 && <Sheet className="py-6 md:py-8" as="div"><Transcript r={r} /></Sheet>}
    </>
  );
}
