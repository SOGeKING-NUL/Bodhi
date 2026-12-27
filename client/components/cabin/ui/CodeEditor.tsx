"use client";

import type { KeyboardEvent } from "react";

export interface CodeEditorProps {
  code: string;
  /** Leave out for a read-only listing, as in the landing page mock. */
  onChange?: (code: string) => void;
  placeholder?: string;
  label?: string;
  className?: string;
}

/** The coding round's editor: mono, numbered lines. Tab indents; Shift+Tab still leaves the editor. */
export function CodeEditor({ code, onChange, placeholder, label = "Your code", className }: CodeEditorProps) {
  const lines = Math.max(code.split("\n").length, 8);
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== "Tab" || e.shiftKey || !onChange) return;
    e.preventDefault();
    const el = e.currentTarget;
    el.setRangeText("    ", el.selectionStart, el.selectionEnd, "end");
    onChange(el.value);
  };
  return (
    <div className={`c-code ${className ?? ""}`}>
      <ol aria-hidden>{Array.from({ length: lines }, (_, i) => <li key={i}>{i + 1}</li>)}</ol>
      <textarea aria-label={label} value={code} readOnly={!onChange} placeholder={placeholder} rows={lines} wrap="off" spellCheck={false} autoCapitalize="off" autoCorrect="off"
        onChange={(e) => onChange?.(e.target.value)} onKeyDown={onKey} />
    </div>
  );
}
