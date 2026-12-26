"use client";

import { useEffect, useRef, useState } from "react";
import { INTERVIEW_REPORT as R, INTERVIEW_REPORT_DATE } from "../_data";
import { Label, Paper, Sheet } from "../_paper/sheet";
import { TURN, useCalm } from "../_scene/calm";
import { ButtonLink, Nameplate, Peg, PicturesReady, useNear } from "../_ui";
import { Cover } from "../report/_parts/EvaluationSheet";
import { Press } from "../report/_parts/Press";

const FIRST = R.improvements[0];
const ASKED = R.questions?.find((q) => q.topic === "Your part");

/** Section 4: Priya across the desk, and the first sheet of a report, which she stamps when you get to it. `example` is the whole of that report. */
export function Notes({ example = "/lab/cabin/report" }: { example?: string }) {
  const root = useRef<HTMLElement>(null), desk = useRef<HTMLDivElement>(null);
  const near = useNear(root), calm = useCalm(TURN.fetch);
  const [stamped, setStamped] = useState(false);
  useEffect(() => {
    const mark = desk.current?.querySelector(".ev-score");
    if (!mark) return;
    const watch = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setStamped(true); watch.disconnect(); } }, { threshold: 1, rootMargin: "0px 0px -10% 0px" });
    watch.observe(mark);
    return () => watch.disconnect();
  }, []);
  return (
    <section ref={root} className="cl-notes" aria-labelledby="cl-notes">
      <div className="c-stage">
        <h2 id="cl-notes" className="c-title">Then she stamps your sheet.</h2>
        <p className="c-lead">After every session your grade arrives as a stamp on your evaluation sheet, with what to change first and a stronger version of each answer.</p>
      </div>

      <div className="cl-marker"><PicturesReady value={near || calm}><Peg who="priya" size={120} state={stamped ? "idle" : "thinking"} /></PicturesReady></div>
      <div ref={desk} className="cl-desk">
        <div className="c-stage">
          <Nameplate name="Priya Sharma" />
          <div className="cl-specimen" role="group" aria-label="A specimen evaluation sheet">
            <Press on={stamped} view="above">
              <Paper>
                <Cover report={R} date={INTERVIEW_REPORT_DATE} aside="Specimen" as="h3">
                  <div className="mt-9 grid items-start gap-x-10 gap-y-8 border-t border-[var(--form-rule)] pt-7 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
                    <div>
                      <Label>Change this first</Label>
                      <p className="heading marked mt-2 text-xl">{FIRST.point}</p>
                      <p className="mt-3">{FIRST.detail}</p>
                    </div>
                    {ASKED && (
                      <Sheet as="div" tone="copy" size="slip" stapled tilt={1} className="m-0 max-w-none">
                        <Label>A stronger answer</Label>
                        <p className="mt-2 font-[650] leading-snug">{ASKED.question}</p>
                        <p className="small mt-2">{ASKED.stronger_answer}</p>
                      </Sheet>
                    )}
                  </div>
                </Cover>
              </Paper>
            </Press>
          </div>
          <ButtonLink href={example} prefetch={false} kind="secondary">Read the whole example</ButtonLink>
        </div>
      </div>
    </section>
  );
}
