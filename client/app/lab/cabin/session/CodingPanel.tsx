"use client";

import { useState } from "react";
import { PROBLEM } from "../_data";
import { Button, CodeEditor, Glide } from "../_ui";

export interface CodingPanelProps {
  code: string;
  onCode: (code: string) => void;
  onDone: () => void;
  /** Phones have no editor: you talk through your approach. */
  editor: boolean;
}

/** The coding round: the problem, which folds away, over the editor. */
export function CodingPanel({ code, onCode, onDone, editor }: CodingPanelProps) {
  const [open, setOpen] = useState(true);
  return (
    <Glide as="section" className="c-panel r-code" aria-label="Coding round">
      <div className="r-problem">
        <div className="flex items-center justify-between gap-4">
          <h2 className="r-problem-title">{PROBLEM.title}</h2>
          <Button kind="quiet" size="sm" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Hide problem" : "Show problem"}</Button>
        </div>
        <div className="r-fold" data-open={open ? "" : undefined} inert={!open}>
          <p className="c-muted max-w-[68ch] pt-1">{PROBLEM.statement}</p>
          <pre className="r-example">{PROBLEM.example}</pre>
        </div>
      </div>
      {editor && <CodeEditor code={code} onChange={onCode} className="r-editor" />}
      <div className="r-code-foot">
        <p className="c-small c-muted">{editor ? "Any language. They can see this as you type, so think out loud." : "There is no editor on a small screen. Talk through your approach."}</p>
        <Button kind="secondary" onClick={onDone}>I&apos;m done</Button>
      </div>
    </Glide>
  );
}
