"use client";

import { Code2, Mic, MicOff } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { personaOf } from "@/lib/data";
import type { RoomState } from "@/lib/live";
import { Room, type Live, type RoomProps } from "./Room";
import { Button } from "./ui";

export function Interview({ info, live, camera }: RoomProps) {
  const { room, caption, speaking, mine, muted, setMuted } = live;
  const who = personaOf(info.setup.persona);
  const [coding, setCoding] = useState(false);

  // The editor opens itself when a problem is put on the table, and only then.
  const problem = room?.problem?.title;
  useEffect(() => { setCoding(Boolean(problem)); }, [problem]);

  return (
    <Room
      info={info} live={live} camera={camera}
      title={<><h1 className="text-lg font-semibold leading-tight">{who.name}</h1><p className="truncate text-bodhi-muted">{info.title}</p></>}
      strip={room?.rounds && <Rounds rounds={room.rounds} now={room.round} />}
      controls={<>
        <Button kind="quiet" aria-pressed={muted} onClick={() => setMuted(!muted)} className={muted ? "border-bodhi-clay-strong! text-bodhi-clay-strong!" : ""}>
          {muted ? <MicOff className="size-5" aria-hidden /> : <Mic className="size-5" aria-hidden />}{muted ? "Unmute" : "Mute"}
        </Button>
        {room?.problem && <Button kind="quiet" aria-expanded={coding} onClick={() => setCoding(!coding)}><Code2 className="size-5" aria-hidden /><span className="max-sm:hidden">{coding ? "Hide problem" : "Show problem"}</span><span className="sm:hidden">Problem</span></Button>}
      </>}
    >
      <div className={`grid h-full ${coding && room?.problem ? "grid-rows-[auto_1fr] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:grid-rows-1" : ""}`}>
        <div className={`flex min-h-0 flex-col items-center justify-center px-5 text-center ${coding ? "py-3" : ""}`}>
          <div className={`relative shrink-0 transition-[width,height] duration-300 ease-out-soft ${coding ? "size-20 lg:size-40" : "size-44 sm:size-60"}`}>
            <VoiceOrb hue={who.hue} speaking={speaking} level={live.level} />
          </div>
          <p aria-live="polite" key={caption?.text} className={`settle mt-6 max-w-[38ch] ${coding ? "line-clamp-4 text-lg" : "min-h-24 text-xl sm:text-2xl"} leading-snug`}>
            {caption?.text ?? `${who.name.split(" ")[0]} is joining`}
          </p>
          <p className={`mt-2 line-clamp-2 max-w-[60ch] text-bodhi-muted ${coding ? "max-lg:hidden" : "min-h-12"}`}>{muted ? "You are muted" : mine}</p>
        </div>
        {coding && room?.problem && <Desk live={live} problem={room.problem} saved={room.code ?? ""} />}
      </div>
    </Room>
  );
}

/** Swells with their actual voice, so you can tell a pause from a finished sentence. */
function VoiceOrb({ hue, speaking, level }: { hue: readonly [string, string]; speaking: boolean; level: () => number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!speaking || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0, now = 0;
    const el = ref.current;
    const draw = () => {
      now += (level() - now) * 0.18;
      if (el) el.style.transform = `scale(${1 + now * 0.14})`;
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(frame); if (el) el.style.transform = ""; };
  }, [speaking, level]);
  return <div ref={ref} aria-hidden className="orb orb-live size-full transition-transform duration-75" style={{ "--a": hue[0], "--b": hue[1] } as React.CSSProperties} />;
}

function Rounds({ rounds, now }: { rounds: { id: string; label: string }[]; now?: string }) {
  const at = rounds.findIndex((r) => r.id === now);
  return (
    <ol className="mt-3 flex gap-1.5 px-5 sm:px-8" aria-label="Rounds">
      {rounds.map((r, i) => (
        <li key={r.id} aria-current={i === at ? "step" : undefined} className="flex-1">
          <span className={`block h-1 rounded-full transition-colors duration-300 ${i <= at ? "bg-bodhi-clay" : "bg-bodhi-line"}`} />
          <span className={`mt-1 block truncate ${i === at ? "font-medium" : "text-bodhi-muted max-sm:sr-only"}`}>{r.label}</span>
        </li>
      ))}
    </ol>
  );
}

/** The problem in writing, and somewhere to work. Phones get the problem and talk it through. */
function Desk({ live, problem, saved }: { live: Live; problem: NonNullable<RoomState["problem"]>; saved: string }) {
  const [code, setCode] = useState(saved);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const change = (text: string) => {
    setCode(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => live.send({ type: "code", text, done: false }), 700);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== "Tab" || e.shiftKey) return; // Shift+Tab still leaves the editor
    e.preventDefault();
    const el = e.currentTarget;
    el.setRangeText("    ", el.selectionStart, el.selectionEnd, "end");
    change(el.value);
  };
  return (
    <section aria-label="Problem" className="mx-5 flex min-h-0 flex-col overflow-y-auto rounded-2xl border border-bodhi-line bg-bodhi-surface sm:mx-8 lg:my-4 lg:ml-0">
      <div className="p-5">
        <h2 className="text-lg font-semibold">{problem.title}</h2>
        <p className="mt-1 whitespace-pre-line">{problem.statement}</p>
        {problem.example && <pre className="mt-3 whitespace-pre-wrap rounded-lg bg-bodhi-sunk px-3 py-2 font-mono text-sm">{problem.example}</pre>}
        <p className="mt-3 text-bodhi-muted lg:hidden">Talk through your approach out loud. The editor needs a larger screen.</p>
      </div>
      <textarea aria-label="Your code" spellCheck={false} autoCapitalize="off" value={code} onKeyDown={onKeyDown} onChange={(e) => change(e.target.value)}
        placeholder="Any language. They can see this as you type, so think out loud."
        className="min-h-40 flex-1 resize-none border-t border-bodhi-line bg-transparent px-5 py-4 font-mono text-[0.95rem] leading-relaxed placeholder:font-sans placeholder:text-bodhi-muted focus:outline-none max-lg:hidden" />
      <div className="flex justify-end border-t border-bodhi-line p-3 max-lg:hidden">
        <Button disabled={live.speaking || !code.trim()} onClick={() => { clearTimeout(timer.current); live.send({ type: "code", text: code, done: true }); }}>I&apos;m done</Button>
      </div>
    </section>
  );
}

