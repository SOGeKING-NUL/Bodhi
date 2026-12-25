"use client";

import { useState } from "react";
import { DISCUSSION_SCRIPT, DISCUSSION_SETUP, SPOKEN } from "../_data";
import { AppShell, HoldKey, LabStates, useLabState } from "../_ui";
import { Check } from "../session/Check";
import { useChoices } from "../session/choices";
import { morph, useMedia, type Cam, type Mic } from "../session/useMedia";
import { LIVE, Room, type RoomStart } from "./Room";

/** "check" is the start of the real flow. */
const CHECKS: Record<string, [Mic, Cam]> = {
  check: ["off", "off"], "mic-asking": ["asking", "off"], "mic-blocked": ["blocked", "off"], "mic-none": ["none", "off"], "mic-on": ["on", "off"],
  "camera-on": ["on", "on"], "camera-unavailable": ["on", "unavailable"],
};
const SUM_UP = DISCUSSION_SCRIPT.findIndex((t) => t.phase === "summary");
const MID: RoomStart = { at: 4, phase: "speaking", spent: 218 };
/** "room" plays the whole discussion; most of the others hold one moment of it. */
const ROOMS: Record<string, RoomStart> = {
  room: LIVE,
  seating: LIVE,
  opening: { at: 0, phase: "speaking", spent: 0, hold: true },
  "floor-open": { at: 0, phase: "open", spent: 18, hold: true },
  speaking: { at: 1, phase: "speaking", spent: 25, hold: true },
  you: { at: 2, phase: "open", spent: 82, you: true, hold: true },
  "cutting-in": { ...MID, you: true, hold: true },
  "turned-to-you": { at: 2, phase: "called", spent: 109, hold: true },
  "sum-up": { at: SUM_UP, phase: "open", spent: 0, hold: true },
  reconnecting: { ...MID, overlay: "reconnecting" },
  lost: { ...MID, overlay: "lost" },
  elsewhere: { ...MID, overlay: "elsewhere" },
  leaving: { ...MID, overlay: "ending" },
  ended: { at: DISCUSSION_SCRIPT.length - 1, phase: "ended", spent: 0 },
};
const STATES = [...Object.keys(CHECKS), ...Object.keys(ROOMS)];

/** The one control of the discussion, to try before it counts. */
function TryKey() {
  const [holding, setHolding] = useState(false);
  return (
    <div className="k-hold">
      <div className="grid gap-1">
        <h2 className="k-name"><span className="c-fine">Hold the space bar to speak</span><span className="c-coarse">Hold the button to speak</span></h2>
        <p className="c-muted">Let go when you are done. If someone else is talking you cut them off, so choose your moment. Try it here.</p>
      </div>
      <HoldKey holding={holding} onHold={setHolding} />
    </div>
  );
}

function Discussion({ state }: { state: string }) {
  const [mic, cam] = CHECKS[state] ?? ["on", "on"];
  const media = useMedia({ mic, cam });
  const setup = useChoices().discussion ?? DISCUSSION_SETUP;
  const [room, setRoom] = useState<RoomStart | undefined>(ROOMS[state]);
  if (room) return <Room media={media} start={room} setup={setup} />;
  return (
    <AppShell>
      <Check media={media} about={`“${setup.topic}” ${setup.minutes} minutes, ${SPOKEN[setup.language]}, with three other candidates and a moderator.`} join="Join the discussion"
        onJoin={() => morph(() => { setRoom(LIVE); scrollTo(0, 0); })}>
        <TryKey />
      </Check>
    </AppShell>
  );
}

export default function DiscussionPage() {
  const state = useLabState(STATES);
  return (
    <>
      <Discussion key={state} state={state} />
      <LabStates states={STATES} />
    </>
  );
}
