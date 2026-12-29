"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { endSession, type SessionInfo } from "@/lib/api";
import { count } from "@/lib/visits";
import { watch } from "@/lib/watch";
import type { Call } from "./useCall";

/** How long the last words stay before the report opens by itself. */
const LAST_LOOK_MS = 2200;

/** What every room does whatever is said in it: the camera checks, the screen kept awake, and the way out to the report. */
export function useLife(info: SessionInfo, call: Call, camera: MediaStream | null) {
  const router = useRouter();
  const { link, leave, signal } = call;
  const video = useRef<HTMLVideoElement>(null);
  const [ending, setEnding] = useState(false);
  const [problem, setProblem] = useState("");
  const report = `/report/${info.id}`;
  const ended = link === "ended";
  const counted = useRef(false); // it can end by itself and by the button
  const finished = useCallback(() => {
    if (!counted.current) count("session_finished", { kind: info.kind });
    counted.current = true;
  }, [info.kind]);

  useEffect(() => {
    if (!ended) return;
    finished();
    leave();
    const t = setTimeout(() => router.replace(report), LAST_LOOK_MS);
    return () => clearTimeout(t);
  }, [ended, finished, leave, router, report]);

  // Also without a camera: leaving the tab is noted either way.
  useEffect(() => watch(camera && video.current, signal), [camera, signal]);

  useEffect(() => {
    let lock: WakeLockSentinel | undefined, gone = false; // phones dim while you only listen
    navigator.wakeLock?.request("screen").then((l) => { if (gone) void l.release(); else lock = l; }, () => {});
    return () => { gone = true; void lock?.release(); };
  }, []);

  const end = useCallback(async () => {
    setEnding(true);
    setProblem("");
    try {
      await endSession(info.id);
      finished();
      leave();
      router.replace(report);
    } catch (e) {
      setProblem((e as Error).message);
      setEnding(false);
    }
  }, [info.id, finished, leave, router, report]);

  return { video, ended, ending, problem, end: () => void end(), report };
}
