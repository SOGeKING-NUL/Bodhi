"use client";

import { Mic as MicIcon, Video } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { loudness, Mic } from "@/lib/audio";
import type { SessionInfo } from "@/lib/api";
import { Button, Page, Problem } from "./ui";

export interface Ready { mic: Mic; camera: MediaStream | null }

/** Make sure they can be heard before anyone starts talking to them. */
export function PreFlight({ info, onReady }: { info: SessionInfo; onReady: (r: Ready) => void }) {
  const [mic, setMic] = useState<Mic | null>(null);
  const [heard, setHeard] = useState(false);
  const [error, setError] = useState("");
  const [camera, setCamera] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState("");
  const bar = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const kept = useRef(false);
  const open = useRef<{ mic?: Mic; camera?: MediaStream }>({});

  useEffect(() => () => {
    if (kept.current) return; // handed to the room
    open.current.mic?.stop();
    open.current.camera?.getTracks().forEach((t) => t.stop());
  }, []);
  useEffect(() => { if (video.current) video.current.srcObject = camera; }, [camera]);

  const allowMic = async () => {
    setError("");
    const m = new Mic();
    let loud = 0;
    m.onChunk = (pcm) => {
      const level = loudness(pcm);
      if (bar.current) bar.current.style.transform = `scaleX(${Math.max(0.02, level)})`;
      if (level > 0.12 && ++loud === 3) setHeard(true);
    };
    try {
      await m.start();
      open.current.mic = m;
      setMic(m);
    } catch (e) {
      m.stop();
      setError((e as Error).name === "NotAllowedError"
        ? "The microphone is blocked. Click the icon at the left of the address bar, allow the microphone, then try again."
        : "We can't find a working microphone. Plug one in or pick another in your browser settings, then try again.");
    }
  };

  const toggleCamera = async () => {
    setCameraError("");
    if (camera) {
      camera.getTracks().forEach((t) => t.stop());
      open.current.camera = undefined;
      return setCamera(null);
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: "user" } });
      open.current.camera = stream;
      setCamera(stream);
    } catch {
      setCameraError("The camera is not available. You can carry on without it.");
    }
  };

  const gd = info.kind === "gd";
  return (
    <Page>
      <h1 className="mt-6 font-serif text-5xl tracking-[-0.02em]">{info.started ? "Ready to carry on?" : "Quick check before you join"}</h1>
      <p className="mt-3 text-lg text-bodhi-muted">{info.title}</p>

      <div className="mt-9 divide-y divide-bodhi-line border-y border-bodhi-line">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-4 py-6">
          <MicIcon className="size-6 shrink-0 text-bodhi-clay-strong" aria-hidden />
          <div className="min-w-48 flex-1">
            <h2 className="text-lg font-medium">Microphone</h2>
            <p className="text-bodhi-muted" aria-live="polite">{!mic ? "Earphones work best, so the other voices don't echo back." : heard ? "We can hear you." : "Say your name out loud."}</p>
            {mic && <div className="mt-3 h-2 max-w-sm overflow-hidden rounded-full bg-bodhi-sunk"><div ref={bar} className="h-full w-full origin-left scale-x-0 rounded-full bg-bodhi-clay transition-transform duration-100" /></div>}
          </div>
          {!mic && <Button kind="quiet" onClick={allowMic}>Turn on<span className="sr-only"> microphone</span></Button>}
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-4 py-6">
          <Video className="size-6 shrink-0 text-bodhi-clay-strong" aria-hidden />
          <div className="min-w-48 flex-1">
            <h2 className="text-lg font-medium">Camera <span className="font-normal text-bodhi-muted">optional</span></h2>
            <p className="max-w-[52ch] text-bodhi-muted">{cameraError || "Your report will mention if you often looked away or left the frame. The video stays on this device."}</p>
          </div>
          {camera && <video ref={video} autoPlay muted playsInline className="aspect-[4/3] w-32 -scale-x-100 rounded-xl bg-bodhi-sunk object-cover" />}
          <Button kind="quiet" onClick={toggleCamera}>{camera ? "Turn off" : "Turn on"}<span className="sr-only"> camera</span></Button>
        </div>
      </div>

      {gd && <p className="mt-6 max-w-[60ch]">Hold <kbd className="rounded-md border border-bodhi-line bg-bodhi-surface px-2 pb-0.5 pt-1 font-sans font-medium">Space</kbd> to speak, or press and hold the button on a phone. When the moderator opens the floor, you have a few seconds to go first.</p>}
      {error && <div className="mt-6"><Problem>{error}</Problem></div>}
      <Button className="mt-8 min-h-13 px-8 text-lg" disabled={!mic} onClick={() => { if (mic) { kept.current = true; onReady({ mic, camera }); } }}>
        {info.started ? "Rejoin" : gd ? "Join the discussion" : "Start the interview"}
      </Button>
      {!mic && <p className="mt-3 text-bodhi-muted">Turn on the microphone to continue.</p>}
    </Page>
  );
}
