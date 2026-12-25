"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Button, ErrorNote, FILL_MS, Glide } from "../_ui";
import "./setup.css";

/** The panel both setup forms are made in. What opens in it (an error, the job description, a round) makes the rest slide, never jump. */
export function Panel({ onSubmit, children }: { onSubmit: (e: FormEvent<HTMLFormElement>) => void; children: ReactNode }) {
  return <Glide as="form" className="c-panel s-panel" parts=".s-part, .s-part > *, .s-group > *, .s-rounds > li:not([data-off]), .s-end" onSubmit={onSubmit as (e: FormEvent<HTMLElement>) => void} noValidate>{children}</Glide>;
}

/** One part of a setup panel, under its own heading. */
export function Part({ title, children }: { title: string; children: ReactNode }) {
  return <section className="s-part"><h2 className="c-heading">{title}</h2>{children}</section>;
}

/** A visible name over a control that already names itself to screen readers. */
export function Group({ label, children }: { label: string; children: ReactNode }) {
  return <div className="s-group"><p className="s-label" aria-hidden>{label}</p>{children}</div>;
}

/** Runs the form: checks it, fills the bar, then goes to `to`. "busy" holds the bar part way so it can be looked at. */
export function useSetup(to: string, view: "busy" | "error" | undefined, check: () => boolean) {
  const router = useRouter();
  const [wait, setWait] = useState<"idle" | "running" | "held">(view === "busy" ? "held" : "idle");
  const [progress, setProgress] = useState(view === "busy" ? 0.6 : 0);
  const [failed, setFailed] = useState(view === "error");

  useEffect(() => {
    if (wait !== "running") return;
    const start = performance.now();
    let full: ReturnType<typeof setTimeout>;
    const tick = setInterval(() => {
      const f = Math.min(1, (performance.now() - start) / 2400);
      setProgress(1 - (1 - f) ** 2);
      if (f < 1) return;
      clearInterval(tick);
      full = setTimeout(() => router.push(to), FILL_MS); // not before the bar is seen to be full
    }, 160);
    return () => { clearInterval(tick); clearTimeout(full); };
  }, [wait, router, to]);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (wait !== "idle") return;
    if (!check()) {
      const form = e.currentTarget;
      requestAnimationFrame(() => form.querySelector<HTMLElement>("[aria-invalid]")?.focus());
      return;
    }
    setFailed(false);
    setProgress(0);
    setWait("running");
  };
  return { submit, busy: wait !== "idle", progress, failed };
}

/** The foot of the panel: a sentence that says back what was chosen, and the button that becomes the bar. */
export function End({ run, busyLabel, blocked, children }: { run: ReturnType<typeof useSetup>; busyLabel: string; blocked?: boolean; children: ReactNode }) {
  return (
    <div className="s-end">
      {run.failed && <ErrorNote>We can&apos;t reach Bodhi. Check your internet connection, then press Continue again. Nothing you typed is lost.</ErrorNote>}
      <div className="s-go">
        <p>{children}</p>
        <span className="c-progbtn">
          <Button type="submit" size="lg" disabled={blocked} busy={run.busy} progress={run.progress} busyLabel={busyLabel}>Continue</Button>
          <span role="status" className="c-progbtn-note">{run.busy ? busyLabel : ""}</span>
        </span>
      </div>
    </div>
  );
}
