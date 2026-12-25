"use client";

import { useEffect, useRef, useState } from "react";

export type Mic = "off" | "asking" | "blocked" | "none" | "on";
export type Cam = "off" | "on" | "unavailable";
export interface Media {
  mic: Mic;
  cam: Cam;
  /** the camera picture, when there is a real one */
  video: MediaStream | null;
  /** loudness from 0 to 1, read every frame; undefined without a real microphone, and the squiggle then makes up a voice */
  level?: () => number;
  askMic: () => void;
  /** lab only: go on as if the microphone worked */
  pretend: () => void;
  setCamera: (on: boolean) => void;
}

/** The microphone and the camera, for the check and for the room after it. Nothing is asked for until the person clicks. */
export function useMedia(start: { mic: Mic; cam: Cam }): Media {
  const [mic, setMic] = useState(start.mic);
  const [cam, setCam] = useState(start.cam);
  const [video, setVideo] = useState<MediaStream | null>(null);
  const [level, setLevel] = useState<() => number>();
  const open = useRef<{ tracks: MediaStreamTrack[]; audio?: AudioContext; gone: boolean }>({ tracks: [], gone: false });

  useEffect(() => {
    const o = open.current;
    o.gone = false;
    return () => { o.gone = true; o.tracks.forEach((t) => t.stop()); void o.audio?.close(); };
  }, []);

  const get = async (what: MediaStreamConstraints) => {
    const stream = await navigator.mediaDevices.getUserMedia(what);
    if (open.current.gone) stream.getTracks().forEach((t) => t.stop());
    else open.current.tracks.push(...stream.getTracks());
    return stream;
  };

  const askMic = async () => {
    setMic("asking");
    try {
      const stream = await get({ audio: true });
      const audio = (open.current.audio = new AudioContext());
      const node = audio.createAnalyser();
      node.fftSize = 512;
      audio.createMediaStreamSource(stream).connect(node);
      const wave = new Uint8Array(node.fftSize);
      setLevel(() => () => {
        node.getByteTimeDomainData(wave);
        return Math.min(1, Math.sqrt(wave.reduce((sum, v) => sum + (v - 128) ** 2, 0) / wave.length) / 34);
      });
      setMic("on");
    } catch (e) {
      setMic(e instanceof DOMException && e.name === "NotFoundError" ? "none" : "blocked");
    }
  };

  const setCamera = async (on: boolean) => {
    video?.getTracks().forEach((t) => t.stop());
    setVideo(null);
    if (!on) return setCam("off");
    try {
      setVideo(await get({ video: { width: 320, height: 412, facingMode: "user" } }));
      setCam("on");
    } catch {
      setCam("unavailable");
    }
  };

  return { mic, cam, video, level, askMic: () => void askMic(), pretend: () => setMic("on"), setCamera: (on) => void setCamera(on) };
}

/** Seconds that pass only while `running`. */
export function useClock(running: boolean, start: number) {
  const [seconds, setSeconds] = useState(start);
  useEffect(() => {
    if (!running) return;
    const tick = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(tick);
  }, [running]);
  return seconds;
}
