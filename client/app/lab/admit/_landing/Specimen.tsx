import { personaOf } from "@/lib/data";
import { CODE } from "../_data";
import { ArrowCurve, Label, Seal, Sheet } from "../_ui";
import { DocHead } from "./DocHead";

const QUESTIONS = [
  { by: "priya", text: "Tell me about yourself." },
  { by: "rajesh", text: "Why that database, and not the other one?", remark: "the next question depends on your answer" },
  { by: "arjun", text: "What did you ship last month?" },
  { by: "meenakshi", text: "Can you do it in one pass?" },
];

/** Sheet 3, set like a question paper: four questions, one per panel member, and the rough-work box for the coding round. */
export function Specimen() {
  return (
    <Sheet aria-labelledby="specimen">
      <DocHead id="specimen" title="Specimen questions" hi="नमूना प्रश्न">
        <p className="typed">Time allowed: about 6 or 45 minutes</p>
        <p className="typed">Answer aloud</p>
      </DocHead>

      <ol className="lp-qs">
        {QUESTIONS.map((q, i) => {
          const p = personaOf(q.by);
          return (
            <li key={q.by}>
              <span className="lp-q__no" aria-hidden>Q{i + 1}.</span>
              <p className="lp-q__text">{q.text}</p>
              <span className="lp-q__by">
                <Seal name={p.name} size={40} />
                <span><b>{p.name}</b><span className="small muted">{p.title}</span></span>
              </span>
              {q.remark && <p className="lp-q__remark"><ArrowCurve ink="marker" size={24} /><span className="hand hand--marker">{q.remark}</span></p>}
            </li>
          );
        })}
      </ol>

      <div className="lp-rough">
        <div className="squared lp-rough__pad">
          <Label hi="कच्चा कार्य">Rough work</Label>
          <pre>{CODE.replaceAll("    ", "  ")}</pre>
        </div>
        <p>A full interview for a coding role has a live coding round. The interviewer sees your code as you type.</p>
      </div>
    </Sheet>
  );
}
