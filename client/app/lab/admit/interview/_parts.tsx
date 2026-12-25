import type { ReactNode } from "react";
import { Button, Label, SectionBar, Sheet, Signature, Stamp } from "../_ui";
import "./setup.css";

/** Forms A and B share one printed frame: a head, the numbered table, and a stub that is signed and torn off. */
export function ApplicationForm({ letter, hi, title, intro, children, name, declaration, error, progress, busyLabel, reading, onSubmit }: {
  letter: "A" | "B"; hi: string; title: string; intro: ReactNode; children: ReactNode;
  /** the candidate's name, signed on the stub */
  name: string;
  declaration: string;
  error?: string;
  progress?: number;
  busyLabel: string;
  /** a resume is still being read: the form cannot go in yet */
  reading?: boolean;
  onSubmit: () => void;
}) {
  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); if (progress == null && !reading) onSubmit(); }}>
      <Sheet perforated="bottom">
        <div className="flex items-start justify-between gap-6">
          <div>
            <h1 className="sheet-title"><span className="sr">{title}: </span>Form {letter}</h1>
            <p className="sheet-title-hi mt-2" lang="hi">{hi}</p>
          </div>
          <Stamp tilt={-7} className="mt-2 max-sm:text-[1.0625rem]">Practice</Stamp>
        </div>
        <div className="mt-6">{intro}</div>
        <SectionBar as="div" className="mt-8">{title}</SectionBar>
        <div className="form">{children}</div>
      </Sheet>
      <Sheet perforated="top" as="div" className="grid items-end gap-x-12 gap-y-6 py-8 md:grid-cols-[minmax(0,1fr)_17rem] md:py-10">
        <div className="min-w-0">
          <Label hi="परीक्षार्थी के हस्ताक्षर">Signature of candidate</Label>
          <p className="mt-2 flex h-11 items-end overflow-hidden border-b border-[var(--form)] pb-1 pl-2">
            {name.trim() ? <Signature name={name.trim()} /> : <span className="small muted">Sign by typing your name above.</span>}
          </p>
          <p className="small muted mt-2">{declaration}</p>
        </div>
        <div>
          {error && <p className="field__error mb-3" role="alert">{error}</p>}
          <Button type="submit" size="lg" full disabled={reading} progress={progress} busyLabel={busyLabel}>Continue</Button>
        </div>
      </Sheet>
    </form>
  );
}

/** Puts the pen on the first entry the examiner has marked. */
export const focusFirst = (form: string, field: string) => document.getElementById(`${form}-${field}`)?.focus();
