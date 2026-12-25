"use client";

import { useRef } from "react";
import { Button } from "./Button";
import { HoldToStamp } from "./HoldToStamp";
import { Paperclip } from "./Icons";
import { useFakeProgress } from "./Progress";

export interface AttachProps {
  /** the attached file's name, or nothing */
  fileName?: string | null;
  /** true while the file is being read */
  reading?: boolean;
  onPick: (file: File) => void;
  onRemove: () => void;
  /** the invitation in the empty box */
  label?: string;
  hint?: string;
  accept?: string;
}

/** The resume box: empty and dashed, then a ticket strip while it is read, then a small page clipped in place. */
export function Attach({ fileName, reading, onPick, onRemove, label = "Attach your resume with a clip", hint = "PDF or DOCX. Optional.", accept = ".pdf,.docx" }: AttachProps) {
  const input = useRef<HTMLInputElement>(null);
  // The real wait is about ten seconds and has no percentage, so the strip climbs and then waits at the end.
  const pct = useFakeProgress(Boolean(reading), 9000);
  const state = reading ? "reading" : fileName ? "attached" : "empty";
  const file = <input ref={input} type="file" accept={accept} aria-label={fileName ? "Replace the file" : label} tabIndex={state === "empty" ? 0 : -1}
    onChange={(e) => { const f = e.target.files?.[0]; if (f) onPick(f); e.target.value = ""; }} />;

  if (state === "reading") {
    return <div className="attach" data-state="reading" aria-busy><Button full disabled progress={pct ?? 0} busyLabel="Reading your resume, about 10 seconds">{label}</Button></div>;
  }
  if (state === "attached") {
    return (
      <div className="attach" data-state="attached">
        <span className="attach__page" aria-hidden><Paperclip size={22} ink="steel" /></span>
        <span className="attach__name typed typed--pen">{fileName}</span>
        <span className="attach__actions">
          <Button variant="quiet" size="sm" onClick={() => input.current?.click()}>Replace</Button>
          <HoldToStamp size="sm" stamp="Removed" onConfirm={onRemove}>Hold to remove</HoldToStamp>
        </span>
        <span className="sr">{file}</span>
      </div>
    );
  }
  return (
    <label className="attach" data-state="empty">
      <Paperclip size={28} />
      <span><span className="attach__label">{label}</span><span className="small muted block">{hint}</span></span>
      {file}
    </label>
  );
}
