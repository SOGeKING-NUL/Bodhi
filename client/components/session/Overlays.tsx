"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Button, ButtonLink, Dialog, ErrorNote, HoldConfirm, Progress } from "@/components/cabin/ui";
import type { Call } from "./useCall";
import type { useLife } from "./useLife";

/** A drop shorter than this mends itself without a word over the room. */
const BLIP_MS = 1200;

export interface OverlaysProps {
  call: Call;
  life: ReturnType<typeof useLife>;
  /** They pressed End and have not decided yet. */
  asking: boolean;
  onAsk: (asking: boolean) => void;
  /** The words for leaving. */
  words: { title: string; stay: string; hold: string };
}

/** Everything that can come between you and the room. The room behind stands still while one is open, and there is always a way to end. */
export function Overlays({ call, life, asking, onAsk, words }: OverlaysProps) {
  const { link, notice, join } = call;
  const router = useRouter();
  const [dropped, setDropped] = useState(false);
  useEffect(() => {
    if (link !== "reconnecting") return setDropped(false);
    const t = setTimeout(() => setDropped(true), BLIP_MS);
    return () => clearTimeout(t);
  }, [link]);

  const show = life.ended ? null : asking ? "ending" : link === "reconnecting" && !dropped ? null : link;
  const stop = <Button kind="quiet" onClick={() => onAsk(true)}>End instead</Button>;
  const one = (id: typeof show, title: string, text: ReactNode, actions: ReactNode, onClose: () => void) => (
    // The close event also fires when we move on to another one ourselves; only the open one may answer it.
    <Dialog open={show === id} onClose={() => { if (show === id) onClose(); }} title={title} actions={actions}>{text}</Dialog>
  );
  const back = () => { if (!life.ending) onAsk(false); };
  return (
    <>
      {one("paused", "Take your time.", "It went quiet, so we paused. Nothing is lost.", <>{stop}<Button onClick={() => join()}>Carry on</Button></>, join)}
      {/* Closing this one leaves the line in the room, which says the same. */}
      {one("reconnecting", "The connection dropped.", <><p>Getting you back in.</p><div className="mt-5 mb-1"><Progress label="Getting you back in" /></div></>, stop, () => {})}
      {one("lost", "We lost the connection.", notice || "Your progress is saved. Check your internet, then rejoin.", <>{stop}<Button onClick={() => join()}>Rejoin</Button></>, join)}
      {/* Closing this one must not take the session away from the tab that has it. */}
      {one("elsewhere", "This session is now running somewhere else.", "It can only be open in one place at a time.", <><ButtonLink href="/home" kind="quiet">Back to home</ButtonLink><Button onClick={() => join()}>Use this tab instead</Button></>, () => router.push("/home"))}
      {one("ending", words.title, (
        <>
          <p>Your report will cover everything up to this point. You can&apos;t rejoin afterwards.</p>
          {life.problem && <div className="mt-4"><ErrorNote>{life.problem}</ErrorNote></div>}
          {life.ending && <div className="mt-5 mb-1"><Progress label="Ending" /></div>}
        </>
      ), life.ending ? null : (
        <>
          <Button kind="secondary" onClick={back}>{words.stay}</Button>
          <HoldConfirm doneLabel="Opening your report" onConfirm={life.end}>{words.hold}</HoldConfirm>
        </>
      ), back)}
    </>
  );
}
