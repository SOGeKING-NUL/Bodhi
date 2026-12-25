"use client";

import { useState } from "react";
import { INTERVIEW_SETUP, SPOKEN } from "../_data";
import { AppShell, LabStates, PEOPLE, useLabState } from "../_ui";
import { Check } from "./Check";
import { keep, useChoices } from "./choices";
import { LIVE, Room, type RoomStart } from "./Room";
import { morph, useMedia, type Cam, type Mic } from "./useMedia";

/** The check: what the microphone and the camera are doing. "check" is the start of the real flow. */
const CHECKS: Record<string, [Mic, Cam]> = {
  check: ["off", "off"], "mic-asking": ["asking", "off"], "mic-blocked": ["blocked", "off"], "mic-none": ["none", "off"], "mic-on": ["on", "off"],
  "camera-on": ["on", "on"], "camera-unavailable": ["on", "unavailable"],
  // From "Resume" on the home page: the same check, then back to where that interview stopped.
  resume: ["off", "off"],
};
const RESUMED: RoomStart = { ask: 2, phase: "speaking", seconds: 842 };
/** The room. "room" plays the whole interview; the others hold one moment of it. */
const ROOMS: Record<string, RoomStart> = {
  room: LIVE,
  speaking: { ask: 1, phase: "speaking", seconds: 252, hold: true },
  listening: { ask: 1, phase: "listening", seconds: 268, hold: true },
  thinking: { ask: 1, phase: "thinking", seconds: 291, hold: true },
  muted: { ask: 2, phase: "listening", seconds: 804, muted: true, hold: true },
  coding: { ask: 3, phase: "listening", seconds: 1451, hold: true },
  "coding-question": { ask: 4, phase: "speaking", seconds: 1862, hold: true },
  paused: { ask: 2, phase: "listening", seconds: 842, overlay: "paused" },
  reconnecting: { ask: 2, phase: "listening", seconds: 842, overlay: "reconnecting" },
  lost: { ask: 2, phase: "listening", seconds: 842, overlay: "lost" },
  elsewhere: { ask: 2, phase: "listening", seconds: 842, overlay: "elsewhere" },
  ending: { ask: 2, phase: "listening", seconds: 842, overlay: "ending" },
  ended: { ask: 6, phase: "ended", seconds: 2468 },
};
const STATES = [...Object.keys(CHECKS), ...Object.keys(ROOMS)];

function Session({ state }: { state: string }) {
  const [mic, cam] = CHECKS[state] ?? ["on", "on"];
  const media = useMedia({ mic, cam });
  const chosen = useChoices().interview;
  const back = state === "resume";
  const setup = (!back && chosen) || INTERVIEW_SETUP;
  const [room, setRoom] = useState<RoomStart | undefined>(ROOMS[state]);
  if (room) return <Room media={media} start={room} setup={setup} />;
  const about = `${setup.role} at ${setup.company}, with ${PEOPLE[setup.persona].name}, ${SPOKEN[setup.language]}. ${back ? "You stopped in the Behavioural round." : `About ${setup.quick ? 6 : 45} minutes.`}`;
  const enter = () => {
    if (back) keep({ interview: INTERVIEW_SETUP }); // the report that follows is about this one
    morph(() => { setRoom(back ? RESUMED : LIVE); scrollTo(0, 0); });
  };
  return <AppShell><Check media={media} about={about} join={back ? "Rejoin the interview" : "Start the interview"} onJoin={enter} /></AppShell>;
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
