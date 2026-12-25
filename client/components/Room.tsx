"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { endSession, type SessionInfo } from "@/lib/api";
import type { useRoom } from "@/lib/live";
import { watch } from "@/lib/watch";
import { Button, Problem } from "./ui";

export type Live = ReturnType<typeof useRoom>;
export interface RoomProps { info: SessionInfo; live: Live; camera: MediaStream | null }

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Everything a live call has whatever kind it is: the clock, leaving, and what happens when the line drops. */
export function Room({ info, live, camera, title, strip, controls, children }: RoomProps & {
  title: ReactNode; strip?: ReactNode; controls: ReactNode; children: ReactNode;
}) {
  const router = useRouter();
  const { link, room, notice, join, leave, send } = live;
  const [asking, setAsking] = useState(false);
  const [ending, setEnding] = useState(false);
  const [problem, setProblem] = useState("");
  const [seconds, setSeconds] = useState(0);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (link !== "ended") return;
    leave();
    router.replace(`/report/${info.id}`);
  }, [link, leave, router, info.id]);

  // The server's clock is the real one; this only keeps it moving between updates.
  useEffect(() => { if (room) setSeconds(room.elapsed); }, [room]);
  useEffect(() => {
    if (link !== "live") return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [link]);

  useEffect(() => {
    if (video.current) video.current.srcObject = camera;
    return watch(camera && video.current, (kind) => send({ type: "event", kind }));
  }, [camera, send]);

  useEffect(() => {
    let lock: WakeLockSentinel | undefined, gone = false; // phones dim while you only listen
    navigator.wakeLock?.request("screen").then((l) => { if (gone) void l.release(); else lock = l; }, () => {});
    return () => { gone = true; void lock?.release(); };
  }, []);

  const end = async () => {
    setEnding(true);
    setProblem("");
    try {
      await endSession(info.id);
      leave();
      router.replace(`/report/${info.id}`);
    } catch (e) {
      setProblem((e as Error).message);
      setEnding(false);
    }
  };

  const stopped = STOPPED[link];
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="flex items-start justify-between gap-4 px-5 pt-5 sm:px-8">
        <div className="min-w-0 flex-1">{title}</div>
        {room && <p className="shrink-0 tabular-nums text-bodhi-muted" aria-label="Time">{clock(seconds)} <span className="hidden sm:inline">of about {room.minutes} min</span></p>}
      </header>
      {strip}

      <main className="relative min-h-0 flex-1">
        {stopped ? (
          <div className="mx-auto flex h-full max-w-md flex-col items-center justify-center px-5 text-center">
            <h1 className="text-2xl font-semibold">{stopped.title}</h1>
            <p className="mt-2 text-bodhi-muted">{(link === "lost" && notice) || stopped.text}</p>
            <Button className="mt-6" onClick={() => void join()}>{stopped.action}</Button>
          </div>
        ) : children}
        {camera && <video ref={video} autoPlay muted playsInline aria-label="Your camera" className="absolute right-4 top-2 aspect-[4/3] w-24 -scale-x-100 rounded-xl bg-bodhi-sunk object-cover sm:bottom-2 sm:left-8 sm:right-auto sm:top-auto sm:w-36" />}
      </main>

      <p role="status" className="min-h-7 px-5 text-center text-bodhi-muted">
        {link === "connecting" ? "Connecting" : link === "reconnecting" ? "The connection dropped. Getting you back in." : stopped ? "" : notice}
      </p>
      <footer className="flex items-center justify-center gap-3 px-5 pb-6 pt-3">
        {!stopped && controls}
        <Button kind="quiet" onClick={() => setAsking(true)}>End</Button>
      </footer>

      <Dialog open={asking} onClose={() => setAsking(false)} title={info.kind === "gd" ? "Leave the discussion?" : "End the interview?"}>
        <p className="mt-2 text-bodhi-muted">Your report will cover everything up to this point. You can&apos;t rejoin afterwards.</p>
        {problem && <div className="mt-4"><Problem>{problem}</Problem></div>}
        <div className="mt-6 flex justify-end gap-2">
          <Button kind="plain" onClick={() => setAsking(false)}>Keep going</Button>
          <Button busy={ending} onClick={end}>{ending ? "Ending" : "End and see my report"}</Button>
        </div>
      </Dialog>
    </div>
  );
}

const STOPPED: Partial<Record<Live["link"], { title: string; text: string; action: string }>> = {
  paused: { title: "Take your time", text: "It went quiet, so we paused. Nothing is lost.", action: "Carry on" },
  elsewhere: { title: "Open in another tab", text: "This session is now running somewhere else.", action: "Use this tab instead" },
  lost: { title: "We lost the connection", text: "Your progress is saved. Check your internet, then rejoin.", action: "Rejoin" },
};

/** Native dialog: focus is trapped and Escape closes it without any code of ours. */
function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open) ref.current?.showModal();
    else ref.current?.close();
  }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} aria-label={title} className="m-auto w-[min(26rem,calc(100vw-2.5rem))] rounded-2xl bg-bodhi-surface p-6 text-bodhi-ink">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </dialog>
  );
}
