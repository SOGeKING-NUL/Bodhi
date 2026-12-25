"use client";

import { useState } from "react";
import { INTERVIEW_REPORT, SESSIONS } from "../_data";
import { Button, CriteriaTable, Ledger, LedgerRow, Marks as MarksOf, PaceRuler, Remark, Stamp, Tabs, Tally } from "../_ui";
import { KitSheet, Row, Spec, Specs } from "./parts";

const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
/** The four bands and the marks they start at, as the server grades them. */
const BANDS = [["Strong", "80 to 100", -5], ["Good", "65 to 79", 4], ["Getting there", "50 to 64", -3], ["Needs work", "Under 50", 5]] as const;
const REGISTER = [{ value: "ready", label: "Ready" }, { value: "loading", label: "Loading" }, { value: "empty", label: "Empty" }, { value: "error", label: "Error" }] as const;

export function Marks() {
  const [stamped, setStamped] = useState(0);
  const [register, setRegister] = useState<(typeof REGISTER)[number]["value"]>("ready");
  return (
    <KitSheet id="marks" intro="Every grade is stamped in the same green, high or low. The word on the stamp carries the difference, not the colour.">
      <ul className="kit-grades" key={stamped}>
        {BANDS.map(([band, range, tilt]) => <li key={band}><Stamp size="lg" tilt={tilt} land={stamped > 0}>{band}</Stamp><span className="kit-num small muted">{range}</span></li>)}
      </ul>
      <p><Button variant="secondary" size="sm" onClick={() => setStamped(stamped + 1)}>Stamp them again</Button></p>
      <Row title="Marks" note="The ring draws itself once.">
        <MarksOf key={stamped} value={INTERVIEW_REPORT.overall_score ?? 0} draw /><MarksOf value={51} /><MarksOf value={83} size="sm" />
      </Row>
      <Row title="Other stamps" note="Red only where something has ended or been removed.">
        <Stamp tilt={-5}>Admitted</Stamp><Stamp tilt={3}>Practice</Stamp><Stamp size="sm" tilt={-3}>Evaluated</Stamp><Stamp tone="alert" size="sm" tilt={4}>Ended</Stamp>
      </Row>
      <Row title="The examiner's pen">
        <Specs min={230}>
          <Spec state="Remark, with an arrow"><Remark arrow>start with the result</Remark></Spec>
          <Spec state="Underlined heading"><p className="heading marked">Change this first</p></Spec>
          <Spec state="Struck out"><p className="typed">We <span className="struck">basically</span> chose Postgres.</p></Spec>
          <Spec state="An error, not a remark"><Remark wrong>We can&apos;t reach Bodhi.</Remark></Spec>
        </Specs>
      </Row>
      <Row title="Criteria"><CriteriaTable caption="How you were marked" outOf={100} rows={[...(INTERVIEW_REPORT.dimensions ?? []).slice(0, 2).map((d) => ({ label: d.label, marks: d.score, note: d.note })), { label: "Communication", marks: 52, note: "The main point usually arrived last." }]} /></Row>
      <Row title="Pace ruler" note="110 to 160 words a minute is comfortable to follow."><div className="w-full"><PaceRuler wpm={148} /></div></Row>
      <Row title="Tally" note="Times spoken in a discussion."><Specs><Spec state="Three"><Tally count={3} /></Spec><Spec state="Twelve"><Tally count={12} /></Spec><Spec state="None"><Tally count={0} /></Spec></Specs></Row>
      <div className="kit-register">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2"><h3 className="kit-row__name">Register of attempts</h3><Tabs label="State of the register" value={register} onChange={setRegister} options={REGISTER} /></div>
        <div className="mt-5 min-h-64" role="tabpanel" aria-label={`Register, ${register}`}>
          {register === "empty" ? <p>Nothing yet. After each session you get a report here: what worked, what to change, and a stronger version of each answer.</p>
            : register === "error" ? <div className="flex flex-wrap items-center gap-x-8 gap-y-2"><Remark wrong>We can&apos;t reach Bodhi. Check your internet connection.</Remark><Button variant="secondary" size="sm" onClick={() => setRegister("ready")}>Try again</Button></div>
            : (
              <Ledger>
                {SESSIONS.slice(0, 4).map((s, i) => (
                  <LedgerRow key={s.id} serial={SESSIONS.length - i} loading={register === "loading"} date={day(s.started_at)} paper={s.kind === "gd" ? "B" : "A"} title={s.title} marks={s.score} status={s.status}
                    href={s.status === "report" ? `/lab/admit/report${s.kind === "gd" ? "/gd" : ""}` : s.status === "live" ? "/lab/admit/session" : undefined} />
                ))}
              </Ledger>
            )}
        </div>
      </div>
    </KitSheet>
  );
}
