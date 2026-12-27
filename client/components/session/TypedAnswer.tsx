"use client";

import { useRef, type FormEvent } from "react";
import { Button, TextArea } from "@/components/cabin/ui";

/** Longer than the server keeps is not worth typing (MAX_TYPED in backend/src/interview.py). */
const MAX = 4000;
/** How often the server is told that you are still at it, so it does not think you have gone quiet. */
const TELL_MS = 5000;

export interface TypedAnswerProps {
  /** Why there is a field at all. Empty once they can hear you again and you are only finishing. */
  why: string;
  draft: string;
  onDraft: (text: string) => void;
  onTyping: () => void;
  onSend: (text: string) => void;
}

/** A place to type while your voice does not reach them, so the interview carries on. */
export function TypedAnswer({ why, draft, onDraft, onTyping, onSend }: TypedAnswerProps) {
  const told = useRef(0);
  const change = (text: string) => {
    onDraft(text);
    if (performance.now() - told.current < TELL_MS) return;
    told.current = performance.now();
    onTyping();
  };
  const send = (e?: FormEvent) => {
    e?.preventDefault();
    if (!draft.trim()) return;
    onSend(draft.trim());
    onDraft("");
  };
  return (
    <form className="r-typed" onSubmit={send}>
      <p role="status" className="r-notice c-small">{why || "We can hear you again. Send this, or clear it and carry on out loud."}</p>
      <TextArea label="Your answer" rows={2} maxLength={MAX} value={draft} onChange={(e) => change(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) send(); }} />
      <Button type="submit" size="sm" disabled={!draft.trim()}>Send answer</Button>
    </form>
  );
}
