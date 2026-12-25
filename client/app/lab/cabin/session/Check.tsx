"use client";

import { useState, type ReactNode } from "react";
import { Button, DeskLamp, ErrorNote, Glide, LevelDots, Toggle } from "../_ui";
import { SelfView } from "./SelfView";
import { useLevel, type Media } from "./useMedia";
import "./check.css";

/** The microphone: off, asking, refused or on. One lamp all the way through: it lights when the microphone does, brightens as you speak, and the words say when you have been heard. */
function MicRow({ media }: { media: Media }) {
  const on = media.mic === "on";
  const level = useLevel(media.analyser, on, 1800);
  const [heard, setHeard] = useState(false);
  if (on && !heard && level > 0.35) setHeard(true);
  const failed = media.mic === "blocked" || media.mic === "none";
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
            <p className="c-muted">{media.mic === "asking" ? "Your browser is asking. Choose Allow." : "You practise out loud, so this one is needed."}</p>
            {!failed && <Button className="mt-1" busy={media.mic === "asking"} busyLabel="Waiting for the microphone" onClick={media.askMic}>Turn on microphone</Button>}
          </>
        )}
      </div>
      {failed && (
        <div className="k-wide">
          <ErrorNote action={<Button kind="secondary" size="sm" onClick={media.askMic}>Try again</Button>}>
            {media.mic === "blocked"
              ? "The microphone is blocked. Click the icon at the left of the address bar, allow the microphone, then try again."
              : "We can't find a microphone. Plug one in, then try again."}
          </ErrorNote>
        </div>
      )}
    </div>
  );
}

export interface CheckProps {
  media: Media;
  /** What you are about to join, in one line. */
  about: string;
  /** The button: "Start the interview". */
  join: string;
  onJoin: () => void;
  /** An extra row between the microphone and the camera. */
  children?: ReactNode;
}

/** The check before joining, for the interview and the discussion. */
export function Check({ media, about, join, onJoin, children }: CheckProps) {
  const ready = media.mic === "on";
  return (
    <div className="c-stage">
      <div className="c-col pt-8 sm:pt-12" style={{ "--w": "560px" } as React.CSSProperties}>
        <h1 className="c-title">Quick check before you join</h1>
        <p className="c-muted mt-3">{about}</p>

        <Glide className="c-panel k-panel mt-8" parts=".k-panel > *, .k-camera-text .c-toggle-track">
          <MicRow media={media} />
          {children}
          <div className="k-camera" data-open={media.cam === "on" ? "" : undefined}>
            <div className="k-camera-text">
              <Toggle checked={media.cam === "on"} onChange={media.setCamera} label={<span className="k-name">Camera</span>} />
              <p className="c-small c-muted">
                {media.cam === "unavailable"
                  ? "The camera is not available. You can carry on without it."
                  : "Optional. The video stays on your device and is never uploaded. Your report mentions if you often looked away or left the frame."}
              </p>
            </div>
            <div className="k-preview">{media.cam === "on" && <SelfView stream={media.video} />}</div>
          </div>
          <div className="k-join">
            <Button size="lg" wide disabled={!ready} onClick={onJoin}>{join}</Button>
            <p className="c-small c-muted">{ready ? "Earphones work best, so nothing echoes back." : "Turn on the microphone to continue."}</p>
          </div>
        </Glide>
      </div>
    </div>
  );
}
