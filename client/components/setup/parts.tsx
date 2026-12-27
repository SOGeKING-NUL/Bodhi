"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Button, ErrorNote, FILL_MS, Glide } from "@/components/cabin/ui";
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

type Stage = "idle" | "sending" | "made";

/** Runs the form: checks it, creates the session on the server, then goes to it. */
export function useSetup(check: () => boolean, create: () => Promise<{ id: string }>) {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>("idle");
  const [error, setError] = useState("");
  const here = useRef(false); // someone who has left this page is not pulled into the session
  useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (stage !== "idle") return;
    if (!check()) {
      const form = e.currentTarget;
      requestAnimationFrame(() => form.querySelector<HTMLElement>("[aria-invalid]")?.focus());
      return;
    }
    setError("");
    setStage("sending");
    try {
      const { id } = await create();
      setStage("made");
      setTimeout(() => { if (here.current) router.push(`/session/${id}`); }, FILL_MS); // not before the bar is seen to be full
    } catch (err) {
      setError((err as Error).message);
      setStage("idle");
    }
  };
  return { submit: (e: FormEvent<HTMLFormElement>) => void submit(e), stage, error };
}

/** The server does not say how far it is, so the bar slows down as it nears the end and only fills when the answer is here. */
function useBar(stage: Stage) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    if (stage !== "sending") return setProgress(stage === "made" ? 1 : 0);
    const start = performance.now();
    const tick = setInterval(() => setProgress(0.9 * (1 - Math.exp((start - performance.now()) / 2200))), 160);
    return () => clearInterval(tick);
  }, [stage]);
  return progress;
}

/** The foot of the panel: a sentence that says back what was chosen, and the button that becomes the bar. */
export function End({ run, busyLabel, blocked, children }: { run: ReturnType<typeof useSetup>; busyLabel: string; blocked?: boolean; children: ReactNode }) {
  const busy = run.stage !== "idle", progress = useBar(run.stage);
  return (
    <div className="s-end">
      {run.error && <ErrorNote>{run.error}</ErrorNote>}
      <div className="s-go">
        <p>{children}</p>
        <span className="c-progbtn">
          <Button type="submit" size="lg" disabled={blocked} busy={busy} progress={progress} busyLabel={busyLabel}>Continue</Button>
          <span role="status" className="c-progbtn-note">{busy ? busyLabel : ""}</span>
        </span>
      </div>
    </div>
  );
}
