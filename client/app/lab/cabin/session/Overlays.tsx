"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Button, Dialog, HoldConfirm, Progress } from "../_ui";

export type Overlay = "paused" | "reconnecting" | "lost" | "elsewhere" | "ending";

/** Which overlay is open. Rejoining takes a moment and then puts you back in the room. */
export function useOverlay(start: Overlay | null) {
  const [overlay, setOverlay] = useState(start);
  const change = (to: Overlay | null) => {
    setOverlay(to);
    if (to === "reconnecting") setTimeout(() => setOverlay((o) => (o === "reconnecting" ? null : o)), 2400);
  };
  return [overlay, change] as const;
}

export interface OverlaysProps {
  show: Overlay | null;
  /** Go back to the room, or to another overlay. */
  onChange: (to: Overlay | null) => void;
  /** The words for leaving, and where it leads. */
  ending: { title: string; stay: string; hold: string; report: string };
}

/** Everything that can come between you and the room. The room behind stands still while one is open. */
export function Overlays({ show, onChange, ending }: OverlaysProps) {
  const router = useRouter();
  const back = () => onChange(null);
  const one = (id: Overlay, title: string, text: ReactNode, actions?: ReactNode, onClose = back) => (
    // The close event also fires when we move on to another overlay ourselves; only the open one may answer it.
    <Dialog open={show === id} onClose={() => { if (show === id) onClose(); }} title={title} actions={actions}>{text}</Dialog>
  );
  const rejoin = () => onChange("reconnecting");
  return (
    <>
      {one("paused", "Take your time.", "It went quiet, so we paused. Nothing is lost.", <Button onClick={back}>Carry on</Button>)}
      {one("reconnecting", "The connection dropped.", <><p>Getting you back in.</p><div className="mt-5 mb-1"><Progress label="Getting you back in" /></div></>)}
      {one("lost", "We lost the connection.", "Your progress is saved. Check your internet, then rejoin.", <Button onClick={rejoin}>Rejoin</Button>, rejoin)}
      {one("elsewhere", "This session is now running somewhere else.", "It can only be open in one place at a time.", <Button onClick={rejoin}>Use this tab instead</Button>, rejoin)}
      {one("ending", ending.title, "Your report will cover everything up to this point. You can't rejoin afterwards.", (
        <>
          <Button kind="secondary" onClick={back}>{ending.stay}</Button>
          <HoldConfirm doneLabel="Opening your report" onConfirm={() => router.push(ending.report)}>{ending.hold}</HoldConfirm>
        </>
      ))}
    </>
  );
}
