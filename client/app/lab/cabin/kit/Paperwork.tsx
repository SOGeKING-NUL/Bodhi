"use client";

import { useEffect, useState } from "react";
import { DISCUSSION_REPORT, INTERVIEW_REPORT, INTERVIEW_REPORT_DATE, ME, SESSIONS } from "../_data";
import { AdmitCard } from "../_paper/AdmitCard";
import { Fold } from "../_paper/Fold";
import { Marks, Stamp, Tally } from "../_paper/pen";
import { Label, Leaders, Paper, Particular, Particulars, SectionBar, Sheet } from "../_paper/sheet";
import { Booklet, CriteriaTable, PaceRuler, Share } from "../_paper/tables";
import { AtDesk } from "../report/_parts/AtDesk";
import { Cover } from "../report/_parts/EvaluationSheet";
import { PenLines } from "../report/_parts/PenLines";
import { Button, Peg, SessionRow } from "../_ui";
import { Block, Chapter, Spec, useNear } from "./parts";

const R = INTERVIEW_REPORT, GD = DISCUSSION_REPORT.stats;
/** The four bands and the marks they start at, as the server grades them. */
const BANDS = [["Strong", "80 and above", -5], ["Good", "65 to 79", 4], ["Getting there", "50 to 64", -3], ["Needs work", "Under 50", 5]] as const;

/** Priya, the desk, the sheet on it, and the stamp. It plays when you get to it. */
function Moment() {
  const [ref, near] = useNear();
  const [take, setTake] = useState(0);
  const [stamping, setStamping] = useState(false);
  useEffect(() => {
    if (!near) return;
    const t = setTimeout(() => setStamping(true), 900);
    return () => clearTimeout(t);
  }, [near, take]);
  return (
    <div ref={ref} className="pk-moment">
      <AtDesk key={take} who="priya" stamping={stamping} sheet={<Cover report={R} date={INTERVIEW_REPORT_DATE} state={stamping ? "marked" : "writing"} as="h3" />}>
        <Button kind="secondary" size="sm" onClick={() => { setStamping(false); setTake(take + 1); }}>Stamp it again</Button>
      </AtDesk>
    </div>
  );
}

export function Paperwork() {
  const [stamped, setStamped] = useState(0);
  const [admitted, setAdmitted] = useState(false);
  const [known, setKnown] = useState(true);
  return (
    <Chapter id="paperwork" title="Paperwork" note="What you are handed: a card to go in with, and the sheet you are marked on. Printed, typed, then written on by hand, all in the one ink, on square paper that lies on the same desk as everything else.">
      <Block wide title="The evaluation sheet" note="The first sheet of a report: a section bar, a table of particulars, the ringed marks, the stamp, and what the interviewer made of it.">
        <Paper><Cover report={R} date={INTERVIEW_REPORT_DATE} as="h3" /></Paper>
      </Block>
      <Block wide title="The moment it is stamped" note="They finish writing, the stamp comes down, the paper gives a little, and the sheet is yours. Under reduced motion the print is there without the stamp.">
        <Moment />
      </Block>
      <Block title="Every band" note="The same ink for all four, so the word tells you how it went and the colour does not judge. At most two on a screen, except here.">
        <Paper><ul className="pk-bands" key={stamped}>{BANDS.map(([band, range, tilt]) => <li key={band}><Stamp size="lg" tilt={tilt} land={stamped > 0}>{band}</Stamp><span className="small muted">{range}</span></li>)}</ul></Paper>
        <Button kind="secondary" size="sm" className="mt-10" onClick={() => setStamped(stamped + 1)}>Stamp them again</Button>
      </Block>
      <Block title="Marks and handwriting" note="A number is ringed by hand and its ring draws itself once. Remarks are in the same pen.">
        <Paper key={stamped} className="pk-line pk-line-loose">
          <Marks value={R.overall_score ?? 0} draw={stamped > 0} /><Marks value={DISCUSSION_REPORT.overall_score ?? 0} size="sm" /><Stamp size="sm" tilt={-3}>Evaluated</Stamp>
          <span className="hand hand--marker max-w-[26ch]">{R.dimensions?.[0].note}</span>
        </Paper>
        <Paper className="pk-pen"><PenLines /></Paper>
      </Block>
      <Block title="How you were marked" note="A tick from 60 up, a cross under it, and never in red. On a phone the remark goes under its row.">
        <Paper><Sheet as="div" className="pk-sheet"><SectionBar as="h3" aside="Sheet 3 of 5">How you were marked</SectionBar>
          <CriteriaTable className="mt-6" caption="How you were marked" rows={(R.dimensions ?? []).map((d) => ({ label: d.label, marks: d.score, note: d.note }))} />
          {R.rounds && <div className="mt-10"><h4 className="heading mb-4">Round by round</h4><Booklet rounds={R.rounds} overall={R.overall_score} /></div>}
        </Sheet></Paper>
      </Block>
      <Block title="The stapled slip" note="A stronger answer, on a copy in tinted paper. It folds, and what is below makes room.">
        <Paper>
          <Sheet as="div" tone="copy" size="slip" stapled tilt={0.6} className="m-0 max-w-[34rem] px-5 py-1">
            <Fold open title={<span className="label">A stronger answer</span>}><p className="pb-4 pt-1">{R.questions?.[0].stronger_answer}</p></Fold>
          </Sheet>
        </Paper>
      </Block>
      <Block title="Counted and measured" note="A ruler for speaking pace, a strip for your share of the talking, and tallies for anything that is counted.">
        <Paper><Sheet as="div" className="pk-sheet">
          <div className="form border-t!">
            <div className="form-row"><Label>Speaking pace</Label><PaceRuler wpm={R.speaking?.wpm ?? 0} /></div>
            <div className="form-row"><Label>Share of the talking</Label><div className="pk-line pt-3"><Share percent={GD?.share ?? 0} /><span className="typed">{GD?.share}%</span></div></div>
            <div className="form-row"><Label>Times you spoke</Label><p className="pt-2.5"><Tally count={GD?.times_spoken ?? 0} /></p></div>
          </div>
        </Sheet></Paper>
      </Block>
      <Block title="Before it is known" note="An entry that is still to come is a dotted line, and it is typed over when it arrives.">
        <Paper>
          <Particulars className="grid-cols-2 md:grid-cols-4">
            <Particular label="Candidate" known={known} className="col-span-2">{R.name}</Particular><Particular label="Date" known={known}>22 Dec 2026</Particular><Particular label="Duration" known={known}>{R.minutes} min</Particular>
          </Particulars>
          <p className="mt-5"><Leaders loading={!known} width="100%" block>{R.headline}</Leaders></p>
        </Paper>
        <Button kind="secondary" size="sm" className="mt-6" onClick={() => setKnown(!known)}>{known ? "Rub them out" : "Type them in"}</Button>
      </Block>
      <Block wide title="The admit card" note="What you are about to sit, as an exam would print it. Going in brings the stamp down and tears off the stub; the button on it is the cabin's own.">
        <div className="pk-admit">
          <AdmitCard name={ME.full_name} paper="Paper A: Interview" medium="English" duration="About 6 minutes (quick) or 45 (full)" panel="Interviewer (AI)" figure={<Peg who="priya" size={72} />} admitted={admitted}
            action={<Button onClick={() => setAdmitted(!admitted)}>{admitted ? "Put the stub back" : "Start practising"}</Button>} />
        </div>
      </Block>
      <Block title="The way back to a sheet" note="Past sessions on the home page: one still live, some marked, one left early.">
        <Spec name="Each row leads to its report"><ul className="c-rows c-panel">{SESSIONS.slice(0, 4).map((s) => <SessionRow key={s.id} session={s} href="/lab/cabin/report" />)}</ul></Spec>
      </Block>
    </Chapter>
  );
}
