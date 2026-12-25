"use client";

import { Paperclip } from "lucide-react";
import { useId, useRef, useState, type DragEvent } from "react";
import { SET } from "./paint";

const TYPES = ".pdf,.docx";

export interface FileDropProps {
  label: string;
  note?: string;
  /** The attached file, if there is one. */
  fileName?: string;
  /** True while the file is being read. */
  reading?: boolean;
  error?: string;
  onFile: (file: File) => void;
  onRemove: () => void;
}

/** Resume upload. One box all the way through: the dashed place to drop a file becomes the sheet that was dropped, with Replace and Remove. */
export function FileDrop({ label, note, fileName, reading, error, onFile, onRemove }: FileDropProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const take = (file?: File | null) => { if (file) onFile(file); };
  const drop = (e: DragEvent) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]); };

  return (
    <div className="c-field">
      <label htmlFor={id}>{label}{note && <span> {note}</span>}</label>
      <input ref={input} id={id} type="file" accept={TYPES} className="c-sr" tabIndex={fileName ? -1 : undefined} aria-describedby={error ? `${id}-sub` : undefined}
        onChange={(e) => { take(e.target.files?.[0]); e.target.value = ""; }} />
      <div className="c-drop" data-over={over ? "" : undefined} data-full={fileName ? "" : undefined} aria-busy={reading || undefined}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDrop={drop}
        onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false); }}>
        {fileName ? (
          <>
            <svg className="c-drop-sheet" width="30" height="38" viewBox="0 0 30 38" aria-hidden>
              <path d="M0 0 H20 L30 10 V38 H0 Z" fill={SET.paper} />
              <path d="M20 0 L30 10 H20 Z" fill={SET.paperLine} />
              <path d="M6 17 H24 M6 23 H24 M6 29 H17" stroke={SET.paperLine} strokeWidth="2" strokeLinecap="round" />
            </svg>
            <div className="c-drop-text">
              <p className="c-drop-name">{fileName}</p>
              <p className="c-small c-faint" role="status">{reading ? "Reading your resume, about 10 seconds" : "Attached. Your interviewer will have read it."}</p>
            </div>
            {reading ? <span className="c-progress c-drop-wait" role="progressbar" aria-label="Reading your resume"><span /></span> : (
              <div className="c-drop-actions">
                <button type="button" className="c-btn" data-kind="quiet" data-size="sm" onClick={() => input.current?.click()}><span className="c-btn-label">Replace</span></button>
                <button type="button" className="c-btn" data-kind="quiet" data-size="sm" onClick={onRemove}><span className="c-btn-label">Remove</span></button>
              </div>
            )}
          </>
        ) : (
          <label htmlFor={id} className="c-drop-empty">
            <Paperclip aria-hidden />
            <span><strong>Choose a PDF or DOCX</strong><span className="c-drop-or">, or drop it here</span></span>
          </label>
        )}
      </div>
      {error && <p id={`${id}-sub`} className="c-field-sub" data-error="" role="alert">{error}</p>}
    </div>
  );
}
