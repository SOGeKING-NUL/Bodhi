"use client";

import { useCallback, useEffect, useState } from "react";
import type { SessionInfo } from "@/lib/api";
import type { Mic } from "@/lib/audio";
import { useRoom, type Link, type RoomState } from "@/lib/live";

/** How long a finished sentence of yours must stand before we say they are thinking: people pause in the middle of an answer. */
const SETTLED_MS = 700;

/**
 * All that a room screen knows about the voice engine. The screens use this and nothing else of lib/live.ts,
 * so an engine can be swapped by filling in the same shape here.
 */
export interface Call {
  link: Link;
  /** Something they should be told now: they were not heard, or what the server said when it gave up. */
  notice: string;
  /** Where the session stands. Null until the server has said. */
  room: RoomState | null;
  /** The last sentence they spoke, from the moment it is heard. `speaker` is a seat in a discussion. */
  said: { speaker: string; text: string } | null;
  speaking: boolean;
  thinking: boolean;
  /** Your words as they are recognised. */
  mine: string;
  /** Why your voice does not reach them, while it does not: then you can type. Empty when all is well. */
  deaf: string;
  /** Why there is no sound from them, while there is none: then you read. Empty when all is well. */
  silent: string;
  muted: boolean;
  /** You are holding the key, in a discussion. */
  holding: boolean;
  /** Your microphone right now, 0 to 1. */
  hearing: () => number;
  /** From a click, or browsers keep the sound off. */
  join: (mic?: Mic) => void;
  leave: () => void;
  mute: (off: boolean) => void;
  hold: (down: boolean) => void;
  code: (text: string, done: boolean) => void;
  /** A typed answer, and the sign that one is on its way. */
  answer: (text: string) => void;
  typing: () => void;
  /** A label from the camera checks. */
  signal: (kind: string) => void;
}

export function useCall({ id, kind }: Pick<SessionInfo, "id" | "kind">): Call {
  const { caption, answered, send, setMuted, join, ...live } = useRoom(id, { holdToTalk: kind === "gd" });
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!answered) return setSettled(false);
    const t = setTimeout(() => setSettled(true), SETTLED_MS);
    return () => clearTimeout(t);
  }, [answered]);

  return {
    link: live.link, notice: live.notice, room: live.room, said: caption, speaking: live.speaking, thinking: settled && !live.speaking,
    mine: live.mine, deaf: live.deaf, silent: live.silent, muted: live.muted, holding: live.holding, hearing: live.hearing, leave: live.leave, mute: setMuted, hold: live.hold,
    join: useCallback((mic?: Mic) => void join(mic), [join]),
    code: useCallback((text: string, done: boolean) => send({ type: "code", text, done }), [send]),
    answer: useCallback((text: string) => send({ type: "answer", text }), [send]),
    typing: useCallback(() => send({ type: "typing" }), [send]),
    signal: useCallback((kind: string) => send({ type: "event", kind }), [send]),
  };
}
