"use client";

import type { CSSProperties, ReactNode } from "react";
import { Button, DeskLamp, ErrorNote, Glide, LevelDots, Toggle } from "@/components/cabin/ui";
import { SelfView } from "./SelfView";
import { useDevices, type Ready } from "./useDevices";
import { useLevel } from "./useLevel";
import "./check.css";

type Devices = ReturnType<typeof useDevices>;

const FAILED = {
  blocked: "The microphone is blocked. Click the icon at the left of the address bar, allow the microphone, then try again.",
  busy: "Another app is using your microphone. Close it, then try again.",
  none: "We can't find a working microphone. Plug one in or pick another in your browser settings, then try again.",
};

/** The microphone: off, asking, refused or on. One lamp all the way through: it lights when the microphone does, brightens as you speak, and the words say when you have been heard. */
function MicRow({ mic, heard, level: read, askMic }: Devices) {
  const on = mic === "on", failed = mic === "blocked" || mic === "busy" || mic === "none" ? FAILED[mic] : "";
  const level = useLevel(read, on);
  return (
    <div className="k-row">
      <DeskLamp on={on} level={level} width={196} />
      <div className="k-text">
        <h2 className="k-name">Microphone</h2>
        {on ? (
          <>
            <p role="status">{heard ? "We can hear you." : "Say your name out loud."}</p>
            <LevelDots level={level} />
          </>
        ) : (
          <>
            <p className="c-muted">{mic === "asking" ? "Your browser is asking. Choose Allow." : "You practise out loud, so this one is needed."}</p>
            {!failed && <Button className="mt-1" busy={mic === "asking"} busyLabel="Waiting for the microphone" onClick={askMic}>Turn on microphone</Button>}
          </>
        )}
      </div>
      {failed && (
        <div className="k-wide">
          <ErrorNote action={<Button kind="secondary" size="sm" onClick={askMic}>Try again</Button>}>{failed}</ErrorNote>
        </div>
      )}
    </div>
  );
}

export interface CheckProps {
  title: string;
  /** What you are about to join, in one line. */
  about: string;
  /** The button: "Start the interview". */
  join: string;
  /** Called inside the click, or the browser keeps the sound off. */
  onJoin: (ready: Ready) => void;
  /** An extra row between the microphone and the camera. */
  children?: ReactNode;
}

/** The check before joining, for the interview and the discussion. Nothing is recorded or sent until they join. */
export function Check({ title, about, join, onJoin, children }: CheckProps) {
  const devices = useDevices();
  const { cam, camera, turnCamera } = devices;
  const ready = devices.mic === "on";
  return (
    <div className="c-stage">
      <div className="c-col pt-8 sm:pt-12" style={{ "--w": "560px" } as CSSProperties}>
        <h1 className="c-title">{title}</h1>
        <p className="c-muted mt-3">{about}</p>

        <Glide className="c-panel k-panel mt-8" parts=".k-panel > *, .k-camera-text .c-toggle-track">
          <MicRow {...devices} />
          {children}
          <div className="k-camera" data-open={camera ? "" : undefined}>
            <div className="k-camera-text">
              <Toggle checked={cam === "on"} onChange={turnCamera} label={<span className="k-name">Camera</span>} />
              <p className="c-small c-muted" role={cam === "unavailable" ? "status" : undefined}>
                {cam === "unavailable"
                  ? "The camera is not available. You can carry on without it."
                  : "Optional. The video stays on your device and is never uploaded. Your report mentions if you often looked away or left the frame."}
              </p>
            </div>
            <div className="k-preview">{camera && <SelfView stream={camera} />}</div>
          </div>
          <div className="k-join">
            <Button size="lg" wide disabled={!ready} onClick={() => { const r = devices.take(); if (r) onJoin(r); }}>{join}</Button>
            <p className="c-small c-muted">{ready ? "Earphones work best, so nothing echoes back." : "Turn on the microphone to continue."}</p>
          </div>
        </Glide>
      </div>
    </div>
  );
}
