"use client";

import { useEffect, useRef, useState } from "react";
import { Button, CodeEditor, Glide } from "@/components/cabin/ui";
import type { RoomState } from "@/lib/live";

const SEND_MS = 700;

export interface CodingPanelProps {
  problem: NonNullable<RoomState["problem"]>;
  /** What was in the editor when they left it. */
  saved: string;
  onCode: (code: string, done: boolean) => void;
  /** They are speaking, so it is not the moment to hand it in. */
  busy: boolean;
  /** Phones have no editor: you talk through your approach. */
  editor: boolean;
}

/** The coding round: the problem, which folds away, over the editor. */
export function CodingPanel({ problem, saved, onCode, busy, editor }: CodingPanelProps) {
  const [open, setOpen] = useState(true);
  const [code, setCode] = useState(saved);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const change = (text: string) => {
    setCode(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onCode(text, false), SEND_MS);
  };
  const done = () => { clearTimeout(timer.current); onCode(code, true); };
  return (
    <Glide as="section" className="c-panel r-code" aria-label="Coding round">
      <div className="r-problem">
        <div className="flex items-center justify-between gap-4">
          <h2 className="r-problem-title">{problem.title}</h2>
          <Button kind="quiet" size="sm" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Hide problem" : "Show problem"}</Button>
        </div>
        <div className="r-fold" data-open={open ? "" : undefined} inert={!open}>
          <p className="c-muted max-w-[68ch] whitespace-pre-line pt-1">{problem.statement}</p>
          {problem.example && <pre className="r-example">{problem.example}</pre>}
        </div>
      </div>
      {editor && <CodeEditor code={code} onChange={change} className="r-editor" />}
      <div className="r-code-foot">
        <p className="c-small c-muted">{editor ? "Any language. They can see this as you type, so think out loud." : "There is no editor on a small screen. Talk through your approach."}</p>
        {editor && <Button kind="secondary" disabled={busy || !code.trim()} onClick={done}>I&apos;m done</Button>}
      </div>
    </Glide>
  );
}
