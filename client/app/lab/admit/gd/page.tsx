"use client";

import { useState } from "react";
import { GD_ROOM } from "../_data";
import { HoldStamp, LabStates, useLabState } from "../_ui";
import { Check, CheckRow } from "../session/Check";
import { useMedia, type Cam, type Mic } from "../session/useMedia";
import { LIVE, Room, type RoomStart } from "./Room";

/** The check: [microphone, camera]. "check" is where the real flow starts. */
const CHECKS: Record<string, [Mic, Cam]> = {
  check: ["off", "off"], "mic-asking": ["asking", "off"], "mic-blocked": ["blocked", "off"], "mic-none": ["none", "off"], "mic-on": ["on", "off"],
  "camera-on": ["on", "on"], "camera-unavailable": ["on", "unavailable"],
};
/** The room: "room" plays the whole discussion, the others hold one moment of it. */
const ROOMS: Record<string, RoomStart> = {
  room: LIVE,
  seating: { at: 0, phase: "seating", seconds: 0, hold: true },
  "floor-open": { at: 3, phase: "open", seconds: 74, hold: true },
  speaking: { at: 4, phase: "talking", seconds: 121, signed: true, hold: true },
  "your-turn": { at: 3, phase: "you", seconds: 82, hold: true },
  "cutting-in": { at: 7, phase: "you", seconds: 236, cut: "aarav", signed: true, hold: true },
  called: { at: 3, phase: "called", seconds: 96, hold: true },
  "sum-up": { at: 10, phase: "open", seconds: 431, signed: true, hold: true },
  reconnecting: { at: 5, phase: "talking", seconds: 168, signed: true, overlay: "reconnecting" },
  lost: { at: 5, phase: "talking", seconds: 168, signed: true, overlay: "lost" },
  elsewhere: { at: 5, phase: "talking", seconds: 168, signed: true, overlay: "elsewhere" },
  leaving: { at: 5, phase: "talking", seconds: 168, signed: true, overlay: "ending" },
  ended: { at: 11, phase: "ended", seconds: 480 },
};
const STATES = [...Object.keys(CHECKS), ...Object.keys(ROOMS)];

function Discussion({ state }: { state: string }) {
  const [mic, cam] = CHECKS[state] ?? ["on", "off"];
  const media = useMedia({ mic, cam });
  const [room, setRoom] = useState<RoomStart | undefined>(ROOMS[state]);
  const [holding, setHolding] = useState(false);
  const [tried, setTried] = useState(false);
  if (room) return <Room media={media} start={room} />;
  return (
    <Check media={media} join="Join the discussion" onJoin={() => { setRoom(LIVE); scrollTo(0, 0); }}
      about={<>Group discussion, {GD_ROOM.minutes} minutes.<br />{GD_ROOM.topic}</>}>
      <CheckRow title="Hold to speak" note="try it now" done={tried}>
        <p className="mt-1">Hold the space bar while you talk and let go when you are done. On a phone, press and hold the button.</p>
        <HoldStamp className="mt-4" holding={holding} onHold={(on) => { setHolding(on); if (!on && holding) setTried(true); }} />
        <p className="small muted mt-5" role="status">{holding ? "Listening to you" : "Holding it while someone else is talking cuts them off, so choose your moment."}</p>
      </CheckRow>
    </Check>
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
