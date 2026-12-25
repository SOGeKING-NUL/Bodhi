"use client";

import { useRef, useState } from "react";
import { CODE, INTERVIEW_SCRIPT, PROBLEM } from "../_data";
import { Button, ButtonLink, Caption, CodeEditor, DeskLamp, EmptyState, ErrorNote, HoldKey, LevelDots, Progress, SkeletonBar, TiltSlider, Timer } from "../_ui";
import { Block, Chapter, Grid, Spec, useNear } from "./parts";

const LINES = INTERVIEW_SCRIPT.filter((t) => t.who === "interviewer");

export function Speak() {
  const [ref, near] = useNear();
  const [holding, setHolding] = useState(false);
  const [level, setLevel] = useState(0.6);
  const heard = useRef<HTMLDivElement>(null);
  // The lamp and the dots follow the hand without a render: both are drawn from --level.
  const speak = (v: number) => heard.current?.querySelectorAll<SVGElement | HTMLElement>(".c-lamp[data-on], .c-dots").forEach((el) => el.style.setProperty("--level", String(v / 100)));
  const [line, setLine] = useState(0);
  const [code, setCode] = useState(CODE);
  return (
    <Chapter id="speak" title="Speak" note="During a session only one thing moves at a time: the words as they are said, or your own voice coming through.">
      <Block title="Captions" note="The words arrive as they are spoken. Large in the room, medium in a side column.">
        <div className="pk-captions">
          <div>
            <Caption speaker="Priya" text={LINES[line].text} />
            <div className="mt-6 text-center"><Button kind="quiet" size="sm" onClick={() => setLine((line + 1) % LINES.length)}>Next line</Button></div>
          </div>
          <Caption size="md" speaker="Aarav" text="I'll start. I think the fear is real. The first tasks a fresher gets are exactly what the tools already do well." />
        </div>
      </Block>
      <Block title="Hold to speak" note="In a discussion you hold the space bar, or the key itself on a phone. It turns marigold because you are live.">
        <div ref={ref} className="pk-hold"><HoldKey holding={holding} onHold={setHolding} spaceBar={near} /></div>
        <Grid n={2}>
          <Spec name="Held" show="held"><HoldKey holding onHold={() => {}} spaceBar={false} /></Spec>
          <Spec name="Disabled, before the floor opens"><HoldKey holding={false} onHold={() => {}} spaceBar={false} disabled /></Spec>
        </Grid>
      </Block>
      <Block title="Being heard" note="In the microphone check the lamp brightens with your voice. In the room, five dots do the same job.">
        <div ref={heard} className="pk-heard">
          <DeskLamp level={level} width={240} />
          <div>
            <TiltSlider label="Drag to pretend you are speaking" value={Math.round(level * 100)} onChange={(v) => setLevel(v / 100)} onSlide={speak} />
            <div className="pk-line mt-6"><LevelDots level={level} /><Timer seconds={254} of="of about 6 min" /><Timer seconds={47} label="Time left" /></div>
          </div>
          <Spec name="Lamp off, microphone off"><DeskLamp on={false} width={120} /></Spec>
        </div>
      </Block>
      <Block title="Coding round" note="Any language. Tab indents, and Shift with Tab leaves the editor.">
        <div className="c-panel overflow-hidden">
          <div className="p-6"><p className="font-semibold">{PROBLEM.title}</p><p className="c-muted c-measure mt-1">{PROBLEM.statement}</p></div>
          <hr className="c-rule" />
          <CodeEditor code={code} onChange={setCode} placeholder="Any language. They can see this as you type, so think out loud." />
        </div>
      </Block>
    </Chapter>
  );
}

export function Wait() {
  return (
    <Chapter id="wait" title="Wait" note="A wait says what it is for. An error gives you a way out. An empty page says what will be there.">
      <Block title="Progress">
        <Grid n={2}>
          <Spec name="Writing your report, no way to measure"><Progress label="Writing your report" /></Spec>
          <Spec name="Uploading, 62%"><Progress value={0.62} label="Uploading" /></Spec>
        </Grid>
      </Block>
      <Block title="Skeleton" note="Bars in the shape of what is coming. How it hands over is pattern 5.">
        <div className="c-panel c-rows">{["62%", "48%"].map((w) => <div key={w} className="c-row pk-ghost"><span className="c-row-main gap-2"><SkeletonBar w={w} h={16} /><SkeletonBar w="24%" h={12} /></span><SkeletonBar w={56} h={20} /></div>)}</div>
      </Block>
      <Block title="Error">
        <div className="grid gap-4">
          <ErrorNote action={<Button kind="secondary" size="sm">Try again</Button>}>We can&apos;t reach Bodhi. Check your internet connection and try again.</ErrorNote>
          <ErrorNote>The microphone is blocked. Click the icon at the left of the address bar, allow the microphone, then try again.</ErrorNote>
        </div>
      </Block>
      <Block title="Nothing yet">
        <div className="c-panel"><EmptyState title="Nothing yet" action={<ButtonLink href="/lab/cabin/interview">Set up an interview</ButtonLink>}>After each session you get a report here: what worked, what to change, and a stronger version of each answer.</EmptyState></div>
      </Block>
    </Chapter>
  );
}
