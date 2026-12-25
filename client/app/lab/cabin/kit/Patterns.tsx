"use client";

import { useState, type ReactNode } from "react";
import type { Language } from "@/lib/api";
import { LANGUAGES } from "@/lib/data";
import {
  Button, ButtonLink, DragPeg, HoldConfirm, LiquidHeart, Magnetic, Menu, ProgressButton, SearchExpand, Segmented, SessionRow, Skeleton, SkeletonBar, TiltSlider, toast, Toggle,
} from "../_ui";
import { SESSIONS } from "../_data";
import { Chapter } from "./parts";

function Pattern({ n, name, use, wide, children }: { n: number; name: string; use: string; wide?: boolean; children: ReactNode }) {
  return (
    <li data-wide={wide ? "" : undefined}>
      <h3><span>{n}</span>{name}</h3>
      <p>{use}</p>
      <div className="pk-demo">{children}</div>
    </li>
  );
}

export function Patterns() {
  const [on, setOn] = useState(false);
  const [language, setLanguage] = useState<Language>("en");
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [minutes, setMinutes] = useState(8);
  const [saved, setSaved] = useState(false);
  const [round, setRound] = useState(0);
  return (
    <Chapter id="patterns" title="Ten patterns" note="The house standard for how things move: one thing turns into the next, and it has weight. Every one works from the keyboard too.">
      <ol className="pk-ten">
        <Pattern n={1} name="Toggle squash" use="The camera in the check, and mute in the room.">
          <Toggle checked={on} onChange={setOn} label="Camera" />
        </Pattern>
        <Pattern n={2} name="Hold to confirm" use="Ending an interview or leaving a discussion. Let go early and it drains.">
          <HoldConfirm onConfirm={() => toast("The interview has ended")} doneLabel="The interview has ended">Hold to end the interview</HoldConfirm>
        </Pattern>
        <Pattern n={3} name="Magnetic button" use="The closing button on the landing page, with a mouse.">
          <Magnetic><ButtonLink href="/lab/cabin/interview" size="lg">Start practising</ButtonLink></Magnetic>
        </Pattern>
        <Pattern n={4} name="Pill glide" use="Language, experience and length. The front edge leads and the back edge follows.">
          <Segmented label="Language" options={LANGUAGES} value={language} onChange={setLanguage} />
        </Pattern>
        <Pattern n={5} name="Skeleton handoff" use="Past sessions on the home page. The last sweep of light is the reveal.">
          <div className="w-full">
            <Skeleton loading={loading} skeleton={<div className="c-panel c-row"><span className="c-row-main gap-2"><SkeletonBar w="64%" h={16} /><SkeletonBar w="38%" h={12} /></span><SkeletonBar w={56} h={20} /></div>}>
              <ul className="c-rows c-panel"><SessionRow session={SESSIONS[1]} href="/lab/cabin/report" /></ul>
            </Skeleton>
            <Button kind="quiet" size="sm" className="mt-3" onClick={() => setLoading(!loading)}>{loading ? "Finish loading" : "Load again"}</Button>
          </div>
        </Pattern>
        <Pattern n={6} name="Button to progress" use="Continue on both setup screens, and saving a report. The button is its own progress bar.">
          <ProgressButton key={round} busyLabel="Preparing your questions" doneLabel="Start the interview" onNext={() => setRound(round + 1)}>Continue</ProgressButton>
        </Pattern>
        <Pattern n={7} name="Origin-aware menu" use="Your account, at the top right of every page. It grows from the corner it hangs on.">
          <Menu label="Account menu" align="start" trigger="NR" triggerClassName="c-chip" items={[{ label: "Home", href: "/lab/cabin/home" }, { label: "Sign out", href: "/lab/cabin" }]} />
        </Pattern>
        <Pattern n={8} name="Search expand" use="Only here for now: no list in the product is long enough to search. Press / to open it.">
          <SearchExpand value={query} onChange={setQuery} placeholder="Search your sessions" />
        </Pattern>
        <Pattern n={9} name="Velocity tilt" use="Only here for now. The thumb stays under your hand, the tag leans with its speed, and both spring to the nearest minute when you let go.">
          <div className="pk-tilt">
            <TiltSlider label="Length of the discussion" value={minutes} onChange={setMinutes} min={5} max={12} format={(v) => `${v} min`} />
            <DragPeg who="arjun" />
          </div>
        </Pattern>
        <Pattern n={10} name="Liquid heart" use="Only here for now: saving an answer to come back to.">
          <span className="flex items-center gap-2"><LiquidHeart pressed={saved} onChange={setSaved} label="Save this answer" /><span className="c-muted" aria-hidden>{saved ? "Saved" : "Save this answer"}</span></span>
        </Pattern>
      </ol>
    </Chapter>
  );
}
