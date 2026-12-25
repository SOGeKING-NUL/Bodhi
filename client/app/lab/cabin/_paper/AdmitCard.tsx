import type { ReactNode } from "react";
import { Signature, Stamp } from "./pen";
import { Label, Paper, SectionBar, Sheet } from "./sheet";

export interface AdmitCardProps {
  name: string;
  /** "Paper A: Interview" */
  paper: string;
  medium: string;
  duration: string;
  /** Who is on the other side, for the box where a photograph goes. */
  panel: string;
  figure: ReactNode;
  /** True brings the stamp down and tears the stub off. False puts both back. */
  admitted: boolean;
  /** The way in, on the stub. */
  action: ReactNode;
}

/** The admit card: what you are about to sit, as an exam would print it. */
export function AdmitCard({ name, paper, medium, duration, panel, figure, admitted, action }: AdmitCardProps) {
  const rows = [["Name of candidate", "नाम", name], ["Medium", "माध्यम", medium], ["Duration", "अवधि", duration], ["Venue", "स्थान", "This browser. Bring earphones."], ["Reporting time", "समय", "Whenever you are ready."]];
  return (
    <Paper>
      <div className="admit" data-in={admitted ? "" : undefined}>
        <Sheet perforated="bottom" className="card" aria-label="Admit card">
          <header className="card__head">
            <div><h3 className="sheet-title">Admit card</h3><p className="sheet-title-hi mt-1.5" lang="hi">प्रवेश पत्र</p></div>
            <div className="text-right"><span className="barcode" aria-hidden>PRACTICE</span><Label>Not an examination</Label></div>
          </header>
          <SectionBar as="div" aside="Practice" className="mt-4">{paper}</SectionBar>
          <div className="card__body">
            <dl className="card__fields">
              {rows.map(([label, hi, value]) => <div key={label} className="card__row"><dt className="label"><span><span className="label__hi" lang="hi">{hi}</span> / {label}</span></dt><dd className="typed">{value}</dd></div>)}
            </dl>
            <div className="card__photo"><span>{figure}</span><span className="label">{panel}</span></div>
          </div>
          <div className="card__signs">
            <div><div className="card__line"><Signature name={name} /></div><Label>Signature of candidate</Label></div>
            <div><div className="card__line"><Signature /></div><Label>Controller of practice (AI)</Label></div>
          </div>
          <span className="card__stamp" aria-hidden={!admitted}><Stamp size="lg" tilt={-9}>Admitted</Stamp></span>
        </Sheet>
        <Sheet as="div" perforated="top" className="card__stub">
          <p className="card__one">Admit {name.split(" ")[0]} · <span lang="hi">प्रवेश</span></p>
          {action}
        </Sheet>
      </div>
    </Paper>
  );
}
