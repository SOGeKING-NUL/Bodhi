"use client";

import { useCallback, useState, type ReactNode } from "react";
import { INTERVIEWERS, Button, Checkbox, Combobox, ErrorNote, FileDrop, HoldKey, Menu, Nameplate, Segmented, SkeletonBar, TextField, Toggle } from "../_ui";
import { Label, Paper, Sheet } from "../_paper/sheet";
import { Stamp } from "../_paper/pen";
import { Block, Chapter } from "./parts";

const NONE = () => {};
const LENGTH = [{ value: "quick", label: "Quick" }, { value: "full", label: "Full" }] as const;

/** A box, and the corner the browser gave it: read off the page, not typed in. */
function Corner({ of, name, children, className = "" }: { of: string; name: string; children: ReactNode; className?: string }) {
  const [radius, setRadius] = useState("");
  const measure = useCallback((el: HTMLElement | null) => { const box = el?.querySelector(of); if (box) setRadius(getComputedStyle(box).borderTopLeftRadius); }, [of]);
  return (
    <figure ref={measure} className={`pk-corner ${className}`}>
      <div inert>{children}</div>
      <figcaption>{name} <code>{radius}</code></figcaption>
    </figure>
  );
}

/** The top left corner of a box, eight times as large. */
const Close = ({ name, children }: { name: string; children: ReactNode }) => (
  <figure className="pk-close"><div inert aria-hidden><div>{children}</div></div><figcaption>{name}</figcaption></figure>
);

export function Shape() {
  return (
    <Chapter id="shape" title="Shape" note="One corner for everything on the screen, a smaller one for what sits inside it and a larger one for what holds it. Paper is cut, so paper is square.">
      <Block title="The same corner, close up" note="A button, a text box, an error and a choice, eight times as large. Lay one over another and they are the same curve.">
        <div className="pk-closeups">
          <Close name="Button"><Button>Continue</Button></Close>
          <Close name="Text box"><input className="c-input" defaultValue="Infosys" tabIndex={-1} /></Close>
          <Close name="Error"><ErrorNote>We can&apos;t reach Bodhi.</ErrorNote></Close>
          <Close name="Choice"><Segmented label="Length" options={LENGTH} value="quick" onChange={NONE} /></Close>
        </div>
      </Block>
      <Block title="Side by side" note="The way they meet in a form: the edges of the button carry on from the edges of the field.">
        <div className="pk-meet" inert>
          <Combobox label="Company" options={[]} defaultValue="Infosys" /><TextField label="Your name" defaultValue="Nikhil Rao" /><Button>Continue</Button>
        </div>
      </Block>
      <Block title="Control" note={<><code>--r-control</code> Whatever you press, fill in or are told something by.</>}>
        <div className="pk-corners">
          <Corner of=".c-btn" name="Button"><Button>Continue</Button></Corner>
          <Corner of=".c-btn" name="Small button"><Button size="sm" kind="secondary">Resume</Button></Corner>
          <Corner of=".c-btn" name="Large button"><Button size="lg">Start</Button></Corner>
          <Corner of=".c-input" name="Text box"><input className="c-input" defaultValue="Nikhil Rao" tabIndex={-1} /></Corner>
          <Corner of=".c-seg" name="Choice"><Segmented label="Length" options={LENGTH} value="full" onChange={NONE} /></Corner>
          <Corner of=".c-toggle-track" name="Switch"><Toggle checked onChange={NONE} label="Camera" labelAfter /></Corner>
          <Corner of=".c-chip" name="Account"><Menu label="Account" trigger="NR" triggerClassName="c-chip" items={[]} /></Corner>
          <Corner of=".c-key" name="Speak key"><HoldKey holding={false} onHold={NONE} spaceBar={false} /></Corner>
          <Corner of=".c-drop" name="File"><FileDrop label="Resume" onFile={NONE} onRemove={NONE} /></Corner>
          <Corner of=".c-error" name="Error"><ErrorNote>The microphone is blocked.</ErrorNote></Corner>
          <Corner of=".c-toast" name="Toast"><div className="c-toast"><span>Resume removed</span><button type="button">Undo</button></div></Corner>
          <Corner of=".c-menu-list" name="Menu"><div data-show="open"><div className="c-menu-list" data-open=""><div role="menuitem">Home</div></div></div></Corner>
        </div>
      </Block>
      <Block title="Chip" note={<><code>--r-chip</code> Whatever sits inside a control, or is too small for its corner.</>}>
        <div className="pk-corners">
          <Corner of=".c-check-box" name="Tick box"><Checkbox label="Resume" checked readOnly /></Corner>
          <Corner of=".c-seg-on" name="Chosen part"><Segmented label="Length" options={LENGTH} value="quick" onChange={NONE} /></Corner>
          <Corner of=".c-plate" name="Nameplate"><Nameplate name={INTERVIEWERS[0]} /></Corner>
          <Corner of=".c-skel-bar" name="Bar"><SkeletonBar w={120} h={16} /></Corner>
        </div>
      </Block>
      <Block title="Panel" note={<><code>--r-panel</code> Whatever holds controls: a panel, a dialog, a scene.</>}>
        <div className="pk-meet-paper">
          <Corner of=".c-panel" name="Panel"><div className="c-panel pk-sample"><p className="c-heading">On the screen</p><p className="c-muted">Eased corners, a hairline edge, and thickness only on what you press.</p><div className="pk-line mt-5"><Button size="sm">Continue</Button><Toggle checked onChange={NONE} label="Camera" /></div></div></Corner>
          <Corner of=".sheet" name="Paper"><Paper><Sheet as="div" className="pk-sample"><Label>On paper</Label><p className="heading mt-1.5">Square, because it was cut.</p><p className="mt-2">Printed, typed into and written on in the ink of the buttons.</p><p className="mt-4"><Stamp size="sm" tilt={-4}>Good</Stamp></p></Sheet></Paper></Corner>
        </div>
      </Block>
    </Chapter>
  );
}
