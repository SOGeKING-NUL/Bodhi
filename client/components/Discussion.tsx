"use client";

import { Mic } from "lucide-react";
import { useEffect } from "react";
import { PEER_HUE } from "@/lib/data";
import { Room, type RoomProps } from "./Room";
import { PersonOrb } from "./ui";

const PHASE = { open: "The floor is open. Anyone can start.", discuss: "", summary: "Time to sum up." };

export function Discussion({ info, live, camera }: RoomProps) {
  const { room, caption, speaking, mine, holding, hold, link } = live;

  useEffect(() => {
    const free = (e: KeyboardEvent) => e.code === "Space" && !document.querySelector("dialog[open]");
    const down = (e: KeyboardEvent) => { if (free(e)) { e.preventDefault(); if (!e.repeat) hold(true); } };
    const up = (e: KeyboardEvent) => { if (e.code === "Space") { if (free(e)) e.preventDefault(); hold(false); } };
    const let_go = () => hold(false); // switching window mid-press never delivers the key-up
    addEventListener("keydown", down);
    addEventListener("keyup", up);
    addEventListener("blur", let_go);
    return () => { removeEventListener("keydown", down); removeEventListener("keyup", up); removeEventListener("blur", let_go); };
  }, [hold]);

  const seats = room?.seats ?? [];
  const talking = !holding && speaking ? caption?.speaker : holding ? "you" : "";
  const nameOf = (id?: string) => (id === "moderator" ? room?.moderator : seats.find((s) => s.id === id)?.name);
  const words = holding || (!speaking && mine) ? { who: "You", text: mine || "Listening to you" } : caption ? { who: nameOf(caption.speaker), text: caption.text } : null;

  return (
    <Room
      info={info} live={live} camera={camera}
      title={<h1 className="max-w-[46ch] text-lg font-semibold leading-tight">{info.title}</h1>}
      controls={
        <button type="button" disabled={link !== "live"} aria-pressed={holding}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); hold(true); }}
          onPointerUp={() => hold(false)} onPointerCancel={() => hold(false)} onContextMenu={(e) => e.preventDefault()}
          className={`inline-flex min-h-16 min-w-64 touch-none select-none items-center justify-center gap-3 rounded-full px-8 pt-1 text-lg font-medium transition-[background-color,scale] duration-150 disabled:opacity-50 ${holding ? "scale-[0.97] bg-bodhi-ink text-white" : "bg-bodhi-clay-strong text-white hover:bg-[#964222]"}`}>
          <Mic className="size-5" aria-hidden />
          {holding ? "Let go to finish" : <><span className="pointer-coarse:hidden">Hold space to speak</span><span className="hidden pointer-coarse:inline">Hold to speak</span></>}
        </button>
      }
    >
      <div className="mx-auto flex h-full max-w-4xl flex-col items-center justify-between gap-4 px-5 py-4 sm:py-8">
        <Seat name={room?.moderator ?? "Moderator"} note="Moderator" hue={["#6F645B", "#D9CEC2"]} on={talking === "moderator"} small />
        <div className="flex min-h-40 flex-col justify-center text-center" aria-live="polite">
          <p className="font-medium text-bodhi-clay-strong">{words?.who ?? " "}</p>
          <p key={words?.who} className="settle mt-1 line-clamp-5 max-w-[42ch] text-xl leading-snug sm:text-2xl">{words?.text ?? "Everyone is taking their seats"}</p>
          <p className="mt-3 text-bodhi-muted">{(!speaking && !holding && room?.phase && PHASE[room.phase]) || " "}</p>
        </div>
        <div className="grid w-full max-w-2xl grid-cols-4 items-end gap-2 sm:gap-6">
          {seats.slice(0, 2).map((s) => <Seat key={s.id} name={s.name} hue={PEER_HUE[s.id]} on={talking === s.id} />)}
          <Seat name="You" on={holding} />
          {seats.slice(2).map((s) => <Seat key={s.id} name={s.name} hue={PEER_HUE[s.id]} on={talking === s.id} />)}
        </div>
      </div>
    </Room>
  );
}

function Seat({ name, note, hue, on, small }: { name: string; note?: string; hue?: readonly [string, string]; on: boolean; small?: boolean }) {
  const size = small ? "size-14" : "size-16 sm:size-24";
  return (
    <div className="flex flex-col items-center text-center">
      <span className={`grid place-items-center rounded-full p-1.5 transition-shadow duration-200 ${on ? "shadow-[0_0_0_3px_var(--clay)]" : ""}`}>
        {hue ? <PersonOrb hue={hue} speaking={on} className={size} />
          : <span className={`${size} grid place-items-center rounded-full border-2 ${on ? "border-bodhi-clay-strong bg-bodhi-clay-soft" : "border-dashed border-bodhi-clay bg-bodhi-surface"}`}><Mic className="size-6 text-bodhi-clay-strong" aria-hidden /></span>}
      </span>
      <span className={`mt-1 ${on ? "font-semibold" : ""}`}>{name}</span>
      {note && note !== name && <span className="text-bodhi-muted">{note}</span>}
      {on && <span className="sr-only">speaking</span>}
    </div>
  );
}
