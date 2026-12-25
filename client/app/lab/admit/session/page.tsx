"use client";

import { useState } from "react";
import { PERSONAS } from "@/lib/data";
import { SETUP } from "../_data";
import { LabStates, useLabState } from "../_ui";
import { Check } from "./Check";
import { LIVE, Room, type RoomStart } from "./Room";
import { useMedia, type Cam, type Mic } from "./useMedia";

/** The check: [microphone, camera]. "check" is where the real flow starts. */
const CHECKS: Record<string, [Mic, Cam]> = {
  check: ["off", "off"], "mic-asking": ["asking", "off"], "mic-blocked": ["blocked", "off"], "mic-none": ["none", "off"], "mic-on": ["on", "off"],
  "camera-on": ["on", "on"], "camera-unavailable": ["on", "unavailable"],
};
/** The room: "room" plays the whole interview, the others hold one moment of it. */
const ROOMS: Record<string, RoomStart> = {
  room: LIVE,
  speaking: { at: 1, phase: "speaking", seconds: 252, hold: true },
  listening: { at: 1, phase: "listening", seconds: 268, hold: true },
  thinking: { at: 1, phase: "thinking", seconds: 291, hold: true },
  muted: { at: 2, phase: "listening", seconds: 804, muted: true, hold: true },
  coding: { at: 3, phase: "listening", seconds: 1451, hold: true },
  "coding-question": { at: 4, phase: "speaking", seconds: 1862, hold: true },
  paused: { at: 2, phase: "listening", seconds: 842, overlay: "paused" },
  reconnecting: { at: 2, phase: "listening", seconds: 842, overlay: "reconnecting" },
  lost: { at: 2, phase: "listening", seconds: 842, overlay: "lost" },
  elsewhere: { at: 2, phase: "listening", seconds: 842, overlay: "elsewhere" },
  ending: { at: 2, phase: "listening", seconds: 842, overlay: "ending" },
  ended: { at: 5, phase: "ended", seconds: 2468 },
};
const STATES = [...Object.keys(CHECKS), ...Object.keys(ROOMS)];
const { role, company, persona, minutes } = SETUP.interview;
const ABOUT = `${role} at ${company}, with ${PERSONAS.find((p) => p.id === persona)?.name}. About ${minutes} minutes.`;

function Session({ state }: { state: string }) {
  const [mic, cam] = CHECKS[state] ?? ["on", "off"];
  const media = useMedia({ mic, cam });
  const [room, setRoom] = useState<RoomStart | undefined>(ROOMS[state]);
  if (room) return <Room media={media} start={room} />;
  return <Check media={media} about={ABOUT} join="Start the interview" onJoin={() => { setRoom(LIVE); scrollTo(0, 0); }} />;
}

export default function SessionPage() {
  const state = useLabState(STATES);
  return (
    <>
      <Session key={state} state={state} />
      <LabStates states={STATES} />
    </>
  );
}
