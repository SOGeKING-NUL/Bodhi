"use client";

import { useEffect, type KeyboardEvent, type ReactNode } from "react";
import { SectionBar } from "../_ui";

/** The squared paper you write code on. `typed` is what the simulated candidate writes, until you touch it yourself. */
export function RoughWork({ code, onCode, onEdit, typed, onTyped, action }: { code: string; onCode: (code: string) => void; onEdit: (code: string) => void; typed?: string; onTyped: () => void; action: ReactNode }) {
  useEffect(() => {
    if (!typed) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { onCode(typed); onTyped(); return; }
    let n = 0;
    const t = setInterval(() => {
      n += 2;
      onCode(typed.slice(0, n));
      if (n >= typed.length) { clearInterval(t); onTyped(); }
    }, 55);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it types one text once; the setters do not change what it does
  }, [typed]);

  const indent = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Escape") return e.currentTarget.blur();
    if (e.key !== "Tab" || e.shiftKey) return;
    e.preventDefault();
    const el = e.currentTarget;
    el.setRangeText("    ", el.selectionStart, el.selectionEnd, "end");
    onEdit(el.value);
  };
  const lines = Math.max(16, code.split("\n").length + 1);

  return (
    <section className="room-rough" aria-label="Rough work">
      <SectionBar as="h2" className="max-md:hidden"><span lang="hi">कच्चा कार्य</span> / Rough work</SectionBar>
      <div className="editor squared max-md:hidden">
        <pre className="editor__no" aria-hidden>{Array.from({ length: lines }, (_, i) => i + 1).join("\n")}</pre>
        <textarea className="editor__code" rows={lines} value={code} wrap="off" spellCheck={false} autoCapitalize="off" autoCorrect="off" aria-label="Your code" aria-describedby="editor-hint"
          onChange={(e) => onEdit(e.target.value)} onKeyDown={indent} />
      </div>
      <div className="mt-4 flex items-start justify-between gap-6">
        <p id="editor-hint" className="small muted max-md:hidden">Any language. They can see this as you type, so think out loud.<span className="sr"> Tab indents. Press Escape, then Tab, to leave the editor.</span></p>
        <p className="small muted md:hidden">There is no editor on a small screen. Talk through your approach.</p>
        {action}
      </div>
    </section>
  );
}
