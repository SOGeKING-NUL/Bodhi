"use client";

import { useEffect, useRef, useState } from "react";
import { Mic } from "@/lib/audio";

export interface Ready { mic: Mic; camera: MediaStream | null }

const stop = (stream?: MediaStream | null) => stream?.getTracks().forEach((t) => t.stop());

/** The microphone and the camera for the check. Nothing is asked for until they click, and all of it is let go if they leave without joining. */
export function useDevices() {
  const [mic, setMic] = useState<"off" | "asking" | "blocked" | "busy" | "none" | "on">("off");
  const [cam, setCam] = useState<"off" | "on" | "unavailable">("off");
  const [heard, setHeard] = useState(false);
  const [camera, setCamera] = useState<MediaStream | null>(null);
  const open = useRef<{ mic?: Mic; camera?: MediaStream | null; gone?: boolean }>({});

  useEffect(() => {
    const o = open.current;
    o.gone = false;
    return () => { o.gone = true; o.mic?.stop(); stop(o.camera); };
  }, []);

  const askMic = async () => {
    setMic("asking");
    const m = new Mic();
    let loud = 0;
    m.onChunk = () => { if (m.level > 0.12 && ++loud === 3) setHeard(true); };
    try {
      await m.start();
      if (open.current.gone) return m.stop();
      open.current.mic = m;
      setMic("on");
    } catch (e) {
      m.stop();
      const { name } = e as Error;
      setMic(name === "NotAllowedError" ? "blocked" : name === "NotReadableError" ? "busy" : "none");
    }
  };

  const turnCamera = async (on: boolean) => {
    stop(open.current.camera);
    open.current.camera = null;
    setCamera(null);
    if (!on) return setCam("off");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: "user" } });
      if (open.current.gone) return stop(stream);
      open.current.camera = stream;
      setCamera(stream);
      setCam("on");
    } catch {
      setCam("unavailable");
    }
  };

  return {
    mic, cam, heard, camera,
    level: () => open.current.mic?.level ?? 0,
    askMic: () => void askMic(),
    turnCamera: (on: boolean) => void turnCamera(on),
    /** Hands both to the room, which stops them from then on. */
    take: (): Ready | null => {
      const o = open.current, { mic: m, camera: c } = o;
      if (!m) return null;
      o.mic = o.camera = undefined; // emptied in place: the cleanup above holds this same object
      return { mic: m, camera: c ?? null };
    },
  };
}
