"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { flushSync } from "react-dom";

export type Mic = "off" | "asking" | "blocked" | "none" | "on";
export type Cam = "off" | "on" | "unavailable";
export interface Media {
  mic: Mic;
  cam: Cam;
  /** The camera, when there is a real one. */
  video: MediaStream | null;
  /** The microphone, when there is a real one. */
  analyser: RefObject<AnalyserNode | null>;
  askMic: () => void;
  setCamera: (on: boolean) => void;
}

/** The microphone and the camera for the check and the room. Nothing is asked for until the person clicks. */
export function useMedia(start: { mic: Mic; cam: Cam }): Media {
  const [mic, setMic] = useState(start.mic);
  const [cam, setCam] = useState(start.cam);
  const [video, setVideo] = useState<MediaStream | null>(null);
  const analyser = useRef<AnalyserNode | null>(null);
  const open = useRef<{ tracks: MediaStreamTrack[]; audio?: AudioContext; gone?: true }>({ tracks: [] });

  useEffect(() => {
    const o = open.current;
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
      const audio = (open.current.audio ??= new AudioContext());
      const node = audio.createAnalyser();
      node.fftSize = 512;
      audio.createMediaStreamSource(stream).connect(node);
      analyser.current = node;
    } catch {
      // ponytail: the lab carries on with a pretend voice when there is no microphone or it is refused.
      // The real screen shows "blocked" or "none found" here; both are in the lab switcher.
    }
    setMic("on");
  };

  const setCamera = async (on: boolean) => {
    video?.getTracks().forEach((t) => t.stop());
    setVideo(null);
    if (!on) return setCam("off");
    try {
      setVideo(await get({ video: { width: 320, height: 240, facingMode: "user" } }));
      setCam("on");
    } catch {
      setCam("unavailable");
    }
  };

  return { mic, cam, video, analyser, askMic: () => void askMic(), setCamera: (on) => void setCamera(on) };
}

/** The microphone level, 0 to 1: the real one if there is a microphone, a pretend voice while `voiced` if not (after `quiet` ms of silence). */
export function useLevel(analyser: RefObject<AnalyserNode | null>, voiced: boolean, quiet = 0) {
  const [level, setLevel] = useState(0);
  useEffect(() => {
    const wave = new Uint8Array(256);
    const from = performance.now() + quiet;
    const read = () => {
      const node = analyser.current;
      const t = performance.now() / 1000;
      if (!node) return setLevel(voiced && performance.now() > from ? 0.3 + 0.62 * Math.abs(Math.sin(t * 6.1) * Math.sin(t * 1.7 + 1)) : 0);
      node.getByteTimeDomainData(wave);
      let sum = 0;
      for (const v of wave) sum += (v - 128) ** 2;
      setLevel(Math.min(1, Math.sqrt(sum / wave.length) / 36));
    };
    const tick = setInterval(read, 90);
    return () => clearInterval(tick);
  }, [analyser, voiced, quiet]);
  return level;
}

const watch = (query: string) => (l: () => void) => { const m = matchMedia(query); m.addEventListener("change", l); return () => m.removeEventListener("change", l); };
const NARROW = "(max-width: 760px)";
const narrowWatch = watch(NARROW);
/** True on a phone-sized screen: the scene is cropped close and the coding round has no editor. */
export const useNarrow = () => useSyncExternalStore(narrowWatch, () => matchMedia(NARROW).matches, () => false);

export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Make a change of layout as a view transition, so things travel to their new place instead of jumping there. */
export function morph(change: () => void) {
  if (!("startViewTransition" in document) || reducedMotion()) return change();
  // A phone that hides its address bar in the middle of one cuts it short. The change itself has happened by then.
  document.startViewTransition(() => flushSync(change)).ready.catch(() => {});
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
