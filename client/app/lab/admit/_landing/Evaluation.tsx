import { Button, Caret, CriteriaTable, Label, Marks, Sheet, Stamp, type Criterion } from "../_ui";
import { DocHead } from "./DocHead";

const CRITERIA: Criterion[] = [
  { label: "Structure", marks: 6, note: "start with the result" },
  { label: "Specifics", marks: 8, note: "good numbers" },
  { label: "Clarity", marks: 7, note: "one idea per sentence" },
  { label: "Listening", marks: 8, note: "you answered what was asked" },
];

/** Sheet 5: what comes back after a session, as a marked specimen. */
export function Evaluation() {
  return (
    <Sheet aria-labelledby="evaluation">
      <DocHead id="evaluation" title="Evaluation sheet" hi="मूल्यांकन पत्रक">
        <Marks value={72} />
      </DocHead>

      <dl className="lp-eval__meta">
        <div><dt className="label !inline">Specimen of</dt><dd className="typed">a report</dd></div>
        <div><dt className="label !inline">Paper</dt><dd className="typed">A, interview</dd></div>
        <div><dt className="label !inline">Panel member</dt><dd className="typed">Priya Sharma (AI)</dd></div>
      </dl>

      <CriteriaTable rows={CRITERIA} caption="How the specimen answer was marked" />

      <div className="lp-answer">
        <div>
          <Label>Q1 · Your answer, as you said it</Label>
          <p className="lp-answer__q">Tell me about yourself in about a minute.</p>
          <p className="lp-answer__typed">
            <span className="struck">Good evening, sir.</span> I&apos;m in the final year of B.Tech in computer science. Last summer I interned at a logistics startup, where I built the orders API in Node and Postgres.{" "}
            <span className="whitespace-nowrap"><Caret ink="marker" size={15} title="Insert here" />In</span> college I made a mess feedback app that about four hundred hostel students use.
          </p>
          <p className="lp-answer__note"><Caret ink="marker" size={15} /><span className="hand hand--marker">your best fact comes last. Say it first.</span></p>
        </div>
        <Sheet as="aside" tone="copy" size="slip" stapled tilt={1.5} className="lp-answer__slip" aria-label="A stronger answer">
          <Label>A stronger answer</Label>
          <p className="small">I build backends that people actually use. My mess feedback app has about four hundred hostel students on it, and last summer I built the orders API for a logistics startup in Node and Postgres.</p>
        </Sheet>
      </div>

      <div className="lp-eval__foot">
        <Button variant="quiet" href="/lab/admit/report">See a full specimen report</Button>
        <Stamp tilt={-7}>Evaluated</Stamp>
      </div>
    </Sheet>
  );
}
