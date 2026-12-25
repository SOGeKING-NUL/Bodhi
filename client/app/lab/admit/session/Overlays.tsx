"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, Dialog, HoldToStamp, Label, Sheet } from "../_ui";

export type Overlay = "paused" | "reconnecting" | "lost" | "elsewhere" | "ending";

/** What is laid over the room. Coming back from a lost connection or another tab passes through "reconnecting". */
export function useOverlay(start?: Overlay) {
  const [overlay, setOverlay] = useState(start);
  const [back, setBack] = useState(false);
  useEffect(() => {
    if (!back) return;
    const t = setTimeout(() => { setBack(false); setOverlay(undefined); }, 2200);
    return () => clearTimeout(t);
  }, [back]);
  return { overlay, setOverlay, rejoin: () => { setOverlay("reconnecting"); setBack(true); } };
}

/** Render inside the room's sheet: the two slips lie on it, the rest are sheets of their own. */
export function Overlays({ overlay, setOverlay, rejoin, ask, report }: ReturnType<typeof useOverlay> & { /** the question asked before leaving */ ask: string; report: string }) {
  const router = useRouter();
  const home = () => router.push("/lab/admit/home");
  return (
    <>
      {overlay === "paused" && (
        <div className="room-paused">
          <Sheet tone="slip-paper" size="slip" as="aside" tilt={-1.5} role="alertdialog" aria-labelledby="paused" className="room-slip p-7">
            <h2 id="paused" className="heading">Take your time.</h2>
            <p className="mt-2">It went quiet, so we paused. Nothing is lost.</p>
            <p className="mt-5"><Button autoFocus onClick={() => setOverlay(undefined)}>Carry on</Button></p>
          </Sheet>
        </div>
      )}
      {overlay === "reconnecting" && (
        <Sheet tone="slip-paper" size="slip" as="aside" tilt={1} role="status" className="room-slip room-slip--top">
          <Label>Reconnecting</Label>
          <p className="typed mt-1">The connection dropped. Getting you back in.</p>
        </Sheet>
      )}
      <Dialog open={overlay === "lost"} onClose={overlay === "lost" ? home : () => {}} title="We lost the connection."
        /* the way back is first in the order, so it takes the focus */
        actions={<><Button className="order-2" onClick={rejoin}>Rejoin</Button><Button variant="quiet" onClick={home}>Back to home</Button></>}>
        <p>Your progress is saved. Check your internet, then rejoin.</p>
      </Dialog>
      <Dialog open={overlay === "elsewhere"} onClose={overlay === "elsewhere" ? home : () => {}} title="Open in another tab"
        actions={<><Button className="order-2" onClick={rejoin}>Use this tab instead</Button><Button variant="quiet" onClick={home}>Back to home</Button></>}>
        <p>This session is now running somewhere else.</p>
      </Dialog>
      <Dialog open={overlay === "ending"} onClose={overlay === "ending" ? () => setOverlay(undefined) : () => {}} title={ask}
        actions={<><Button variant="quiet" onClick={() => setOverlay(undefined)}>Keep going</Button><HoldToStamp stamp="Ended" onConfirm={() => router.push(report)}>Hold to end and see my report</HoldToStamp></>}>
        <p>Your report will cover everything up to this point. You can&rsquo;t rejoin afterwards.</p>
      </Dialog>
    </>
  );
}
