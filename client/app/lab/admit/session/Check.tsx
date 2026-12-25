"use client";

import { useEffect, useState, type KeyboardEvent, type ReactNode } from "react";
import { AppShell, Button, PhotoBox, Remark, Sheet, Squiggle, StrikeToggle, Tick } from "../_ui";
import type { Media } from "./useMedia";
import "./room.css";

/** One line of the checklist: a printed box, ticked by pen once it is done. */
export function CheckRow({ title, note, done, children }: { title: string; note?: string; done: boolean; children: ReactNode }) {
  return (
    <li className="check-row">
      <span className="check-box" role="img" aria-label={done ? "Done" : "Not done yet"}>{done && <Tick size={34} draw />}</span>
      <div className="min-w-0 flex-1">
        <h2 className="heading text-[1.25rem]">{title}{note && <span className="small muted ml-2 font-[420] [font-stretch:100%]">{note}</span>}</h2>
        {children}
      </div>
    </li>
  );
}

const TROUBLE = {
  blocked: "The microphone is blocked. Click the icon at the left of the address bar, allow the microphone, then try again.",
  none: "No microphone was found. Plug one in, then try again.",
};

/** In the discussion check the space bar speaks from anywhere on the page. On these controls it has to press the control instead. */
const keepSpace = (e: KeyboardEvent) => { if (e.key === " ") e.stopPropagation(); };

export function Check({ media, about, join, onJoin, children }: { media: Media; about: ReactNode; join: string; onJoin: () => void; children?: ReactNode }) {
  const { mic, cam, level } = media;
  const [heard, setHeard] = useState(false);

  // A real voice has to be loud enough once. Without a microphone the lab "hears" you after a moment.
  useEffect(() => {
    if (mic !== "on" || heard) return;
    if (!level) { const t = setTimeout(() => setHeard(true), 2400); return () => clearTimeout(t); }
    const t = setInterval(() => { if (level() > 0.16) setHeard(true); }, 100);
    return () => clearInterval(t);
  }, [mic, level, heard]);

  return (
    <AppShell className="gap-0">
      <Sheet size="narrow" perforated="bottom">
        <h1 className="sheet-title text-[clamp(2.5rem,10vw,3.5rem)]">Check at the door</h1>
        <p className="sheet-title-hi mt-1" lang="hi">प्रवेश पर जाँच</p>
        <p className="typed mt-5">{about}</p>

        <ul className="mt-6 border-t-[1.5px] border-[var(--form)]" aria-label="Quick check before you join">
          <CheckRow title="Microphone" done={mic === "on" && heard}>
            {mic === "on" ? (
              <>
                <p className="mt-1" role="status">{heard ? "We can hear you." : "Say your name out loud."}</p>
                <Squiggle active level={level} className="mt-2 h-10 max-w-[320px]" />
              </>
            ) : (
              <>
                {mic === "blocked" || mic === "none" ? <div role="alert" className="mt-1"><Remark>{TROUBLE[mic]}</Remark></div> : <p className="mt-1">This is a spoken paper, so we need to hear you.</p>}
                <p className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2" onKeyDown={keepSpace} onKeyUp={keepSpace}>
                  <Button variant="secondary" disabled={mic === "asking"} onClick={media.askMic}>{mic === "off" ? "Turn on microphone" : mic === "asking" ? "Waiting for your browser" : "Try again"}</Button>
                  {mic !== "off" && mic !== "asking" && <Button variant="quiet" size="sm" onClick={media.pretend}>Lab only: go on without one</Button>}
                </p>
                {mic === "asking" && <p className="small muted mt-3" role="status">Your browser is asking. Choose Allow.</p>}
              </>
            )}
            <p className="small muted mt-3">Earphones work best, so the other {children ? "voices don’t" : "voice doesn’t"} echo back.</p>
          </CheckRow>

          {children}

          <CheckRow title="Camera" note="optional" done={cam === "on"}>
            <div className="mt-1 grid grid-cols-[minmax(0,1fr)_auto] grid-rows-[auto_1fr] gap-x-5">
              <div onKeyDown={keepSpace} onKeyUp={keepSpace}><StrikeToggle label="Camera" checked={cam === "on"} onChange={media.setCamera} note="" /></div>
              <div className="col-start-1 row-start-2 max-sm:col-span-2 max-sm:mt-3">
                {cam === "unavailable"
                  ? <div role="alert"><Remark>The camera is not available. You can carry on without it.</Remark></div>
                  : <p className="small muted">Strike out whichever does not apply. The checks run in your browser and the video is never uploaded. The report mentions if you often looked away or left the frame.</p>}
              </div>
              <PhotoBox stream={media.video} empty={cam === "on" ? "Your camera" : "Camera off"} caption="Stays on this device" className="col-start-2 row-start-1 w-[104px] text-center sm:row-span-2 [&>span]:w-[92px]" />
            </div>
          </CheckRow>
        </ul>
      </Sheet>
      <Sheet size="narrow" perforated="top" as="div" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 py-7">
        <p className="small" role="status">{mic === "on" ? "Whenever you are ready." : "Turn on the microphone to continue."}</p>
        <Button size="lg" className="max-sm:w-full" disabled={mic !== "on"} onClick={onJoin}>{join}</Button>
      </Sheet>
    </AppShell>
  );
}
