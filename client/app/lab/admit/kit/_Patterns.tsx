"use client";

import { useState, type ReactNode } from "react";
import { Button, HoldToStamp, Leaders, Magnetic, Menu, Progress, SearchExpand, StarMark, StrikeToggle, Switch, Tabs, TiltSlider } from "../_ui";
import { KitSheet } from "./parts";

const nothing = () => {};

function Pattern({ title, does, where, children }: { title: string; does: string; where: string; children: ReactNode }) {
  return (
    <li className="kit-pattern">
      <div><h3 className="heading">{title}</h3><p>{does}</p><p className="small muted mt-1">{where}</p></div>
      <div className="kit-pattern__demo">{children}</div>
    </li>
  );
}

export function Patterns() {
  const [camera, setCamera] = useState(false);
  const [muted, setMuted] = useState(false);
  const [ended, setEnded] = useState(0);
  const [tab, setTab] = useState("answers");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(0);
  const [query, setQuery] = useState("");
  const [pace, setPace] = useState(148);
  const [starred, setStarred] = useState(false);
  return (
    <KitSheet id="patterns" intro="The house motions, translated into paperwork. All ten work: try them with a mouse, a finger or the keyboard.">
      <ol className="kit-patterns">
        <Pattern title="Strike and slide" does="The pen crosses out what does not apply. The block stretches as it slides." where="Camera at the check, mute in the interview room.">
          <StrikeToggle label="Camera" note="" checked={camera} onChange={setCamera} /><Switch checked={muted} onChange={setMuted}>{muted ? "You are muted" : "Mute"}</Switch>
        </Pattern>
        <Pattern title="Hold to stamp" does="A stamp comes down while you hold, and lands. Let go and it lifts away." where="Ending a session, removing a resume.">
          <HoldToStamp key={ended} stamp="Ended" onConfirm={nothing}>Hold to end</HoldToStamp><Button variant="quiet" size="sm" onClick={() => setEnded(ended + 1)}>Reset</Button>
        </Pattern>
        <Pattern title="Picked-up stub" does="The button leans to the cursor like a slip being lifted. Mouse only." where="The tear-off stub of the admit card.">
          <Magnetic turn={2}><Button size="lg" href="/lab/admit/home">Start practising</Button></Magnetic>
        </Pattern>
        <Pattern title="Glide" does="The front edge of the swipe arrives first and the back catches up." where="Every row of segments, such as length and language here.">
          <Tabs label="Report sections" value={tab} onChange={setTab} options={[{ value: "answers", label: "Answers" }, { value: "marks", label: "Marks" }, { value: "transcript", label: "Transcript" }]} />
        </Pattern>
        <Pattern title="Typed over the dots" does="Dotted leaders hold the place, then the entry is typed over them." where="Your file and the register while they load, the report while it is written.">
          <span className="grid w-full max-w-80 grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 gap-y-2">
            <span className="label">Name</span><Leaders block loading={loading}><span className="typed typed--pen">Nikhil Rao</span></Leaders>
            <span className="label">Role</span><Leaders block loading={loading}><span className="typed typed--pen">Backend Engineer</span></Leaders>
          </span>
          <Button variant="secondary" size="sm" onClick={() => setLoading(!loading)}>{loading ? "Type it in" : "Back to dots"}</Button>
        </Pattern>
        <Pattern title="Button to ticket" does="The button turns into a ticket strip, fills, and comes back as the next step." where="Handing in a form, saving a report as a PDF.">
          <Progress key={sent} busyLabel="Preparing your questions" doneLabel="Open the room" duration={2600}>Continue</Progress><Button variant="quiet" size="sm" onClick={() => setSent(sent + 1)}>Reset</Button>
        </Pattern>
        <Pattern title="Slip menu" does="It unfolds from the corner of the button that opened it." where="Kept for the report's actions on a small screen.">
          <Menu trigger="This report" items={[{ label: "Practise again", onSelect: nothing }, { label: "Save as PDF", onSelect: nothing }]} />
        </Pattern>
        <Pattern title="Unrolling search" does="The magnifier unrolls into a ruled line, and never closes on your words." where="Kept for a long register. Press / to open it here.">
          <SearchExpand value={query} onChange={setQuery} placeholder="Search the register" label="Search the register" />
        </Pattern>
        <Pattern title="Swinging tag" does="The tag swings with the speed of your drag and settles." where="Kept for a pace drill. Drag it quickly.">
          <div className="w-full"><TiltSlider label="Speaking pace" min={80} max={200} value={pace} onChange={setPace} format={(v) => `${v} wpm`} /></div>
        </Pattern>
        <Pattern title="Examiner's star" does="Drawn in one line, then hatched in with the same pen." where="Kept for marking an answer to practise again.">
          <StarMark pressed={starred} onChange={setStarred} label="Mark this answer to practise again" /><span className="small muted">{starred ? "Marked to practise again" : "Mark this answer"}</span>
        </Pattern>
      </ol>
    </KitSheet>
  );
}
