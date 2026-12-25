"use client";

import { Mic, MoreHorizontal } from "lucide-react";
import { Fragment, useState } from "react";
import { ThemeSwitch } from "../../_theme/ThemeSwitch";
import { Button, ButtonLink, Dialog, HoldConfirm, LabStates, Menu, Timer, toast, Toggle, Tooltip, Wordmark, type ButtonKind } from "../_ui";
import { Block, Chapter, Spec, type Show } from "./parts";

const KINDS: { kind: ButtonKind; words: string; use: string }[] = [
  { kind: "primary", words: "Continue", use: "The one next step" },
  { kind: "secondary", words: "Try again", use: "Another way on" },
  { kind: "quiet", words: "Keep going", use: "Staying put" },
  { kind: "danger", words: "Hold to end", use: "Ends something" },
];
const HELD: [string, Show?][] = [["At rest"], ["Hover", "hover"], ["Focus", "focus"], ["Press", "press"]];
const MORE = [
  { label: "Practise again", href: "/lab/cabin/interview" },
  { label: "Save as PDF", onSelect: () => toast("Saved as PDF") },
  { label: "Delete session", danger: true, onSelect: () => toast("Session deleted", { label: "Undo", run: () => toast("Session restored") }) },
];

export function Press() {
  const [dialog, setDialog] = useState(false);
  const [muted, setMuted] = useState(false);
  return (
    <Chapter id="press" title="Press" note="Buttons are blocks with real thickness. They sink when you press them. Anything that floats has a soft shadow, and nothing else does.">
      <Block wide title="Four kinds, every state">
        <div className="pk-matrix">
          <span />{[...HELD.map(([n]) => n), "Disabled", "Busy, or held"].map((n) => <span key={n} className="pk-matrix-top">{n}</span>)}
          {KINDS.map(({ kind, words, use }) => (
            <Fragment key={kind}>
              <p className="pk-matrix-kind"><b>{kind}</b><span>{use}</span></p>
              {HELD.map(([name, show]) => <Spec key={name} name={name} show={show}>{kind === "danger" ? <HoldConfirm onConfirm={() => toast("The interview has ended")}>{words}</HoldConfirm> : <Button kind={kind}>{words}</Button>}</Spec>)}
              <Spec name="Disabled"><Button kind={kind} disabled>{words}</Button></Spec>
              {kind === "danger"
                ? <Spec name="Held" show="held"><HoldConfirm onConfirm={() => {}}>{words}</HoldConfirm></Spec>
                : <Spec name="Busy"><Button kind={kind} busy busyLabel="Preparing your questions">{words}</Button></Spec>}
            </Fragment>
          ))}
        </div>
      </Block>
      <Block title="Sizes" note="36, 44 and 56 high. The small one still has a 44 px target.">
        <div className="pk-line">
          <Button size="sm">Resume</Button>
          <Button>Start practising</Button>
          <Button size="lg">Start the interview</Button>
          <Button kind="secondary"><Mic aria-hidden />Turn on microphone</Button>
          <ButtonLink href="/lab/cabin/home" kind="secondary">Back to home</ButtonLink>
        </div>
      </Block>
      <Block title="What opens" note="Each one grows out of the thing you pressed. The menu takes arrow keys, and Escape closes it.">
        <div className="pk-opens">
          <Spec name="Menu, open" show="open">
            <div className="c-menu-list" data-open="">{MORE.map((m) => <div key={m.label} role="menuitem" data-danger={m.danger ? "" : undefined}>{m.label}</div>)}</div>
          </Spec>
          <Spec name="Dialog, open" show="open">
            <dialog open className="c-dialog"><div className="c-dialog-body">
              <p className="c-heading">End the interview?</p>
              <p className="c-dialog-text">Your report will cover everything up to this point. You can&apos;t rejoin afterwards.</p>
              <div className="c-dialog-actions"><Button kind="quiet">Keep going</Button><HoldConfirm onConfirm={() => {}}>Hold to end</HoldConfirm></div>
            </div></dialog>
          </Spec>
        </div>
        <div className="pk-line mt-8">
          <Spec name="Tooltip, shown" show="hover"><Tooltip text="Practise, save, delete"><span className="c-chip"><MoreHorizontal size={18} aria-hidden /></span></Tooltip></Spec>
          <Spec name="Toast, with a way back" show="open"><div className="c-toast"><span>Session deleted</span><button type="button">Undo</button></div></Spec>
        </div>
        <div className="pk-line pk-try">
          <Tooltip text="Practise, save, delete"><Menu label="More" align="start" triggerClassName="c-chip" trigger={<MoreHorizontal size={18} aria-hidden />} items={MORE} /></Tooltip>
          <Button kind="secondary" onClick={() => setDialog(true)}>Open the dialog</Button>
          <Button kind="secondary" onClick={() => toast("Your report is ready", { label: "Open", run: () => {} })}>Show a toast</Button>
        </div>
      </Block>
      <Block title="The bar on top" note="The wordmark, the time of day and your account on every page. In a room it holds only the clock, mute and the way out.">
        <div className="pk-bar">
          <Wordmark href="/lab/cabin/home" /><span className="grow" /><ThemeSwitch />
          <Menu label="Account" trigger="NR" triggerClassName="c-chip" items={[{ label: "Home", href: "/lab/cabin/home" }, { label: "Sign out", href: "/lab/cabin" }]} />
        </div>
        <div className="pk-bar mt-4">
          <Wordmark href="/lab/cabin/home" /><Timer seconds={254} /><span className="c-small c-muted">Technical</span><span className="grow" />
          <Toggle checked={muted} onChange={setMuted} label="Mute" /><Button kind="danger" size="sm" onClick={() => setDialog(true)}>End</Button>
        </div>
        <p className="pk-aside mt-6">Lab scaffolding, not design: it switches a screen between its states.</p>
        <div className="pk-lab"><LabStates states={["ready", "loading", "empty", "error"]} /></div>
      </Block>
      <Dialog open={dialog} onClose={() => setDialog(false)} title="End the interview?"
        actions={<><Button kind="quiet" onClick={() => setDialog(false)}>Keep going</Button><HoldConfirm onConfirm={() => setDialog(false)}>Hold to end and see my report</HoldConfirm></>}>
        Your report will cover everything up to this point. You can&apos;t rejoin afterwards.
      </Dialog>
    </Chapter>
  );
}
