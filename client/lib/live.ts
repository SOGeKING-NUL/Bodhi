"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getToken, WS_BASE } from "./api";
import { Mic, Player } from "./audio";

/** connecting -> live -> ended, with three ways to be interrupted. */
export type Link = "connecting" | "live" | "reconnecting" | "paused" | "elsewhere" | "lost" | "ended";

export interface RoomState {
  // interview
  round?: string;
  rounds?: { id: string; label: string }[];
  problem?: { title: string; statement: string; example: string } | null;
  code?: string;
  // group discussion
  phase?: "open" | "discuss" | "summary";
  topic?: string;
  seats?: { id: string; name: string }[];
  moderator?: string;
  // both
  minutes: number;
  elapsed: number;
}

/** One live call: the socket, the microphone and the speaker, kept in step with the server. */
export function useRoom(id: string, opts: { holdToTalk: boolean }) {
  const [link, setLink] = useState<Link>("connecting");
  const [room, setRoom] = useState<RoomState | null>(null);
  const [caption, setCaption] = useState<{ speaker: string; text: string } | null>(null);
  const [speaking, setSpeaking] = useState(false);          // someone on their side is audible
  const [mine, setMine] = useState("");                     // the candidate's words as they are recognised
  const [answered, setAnswered] = useState(false);          // the last thing recognised was a finished sentence of theirs
  const [deaf, setDeaf] = useState("");                     // why they cannot hear us, while speech recognition is down
  const [silent, setSilent] = useState("");                 // why we cannot be heard, while speech synthesis is down
  const [muted, setMutedState] = useState(false);
  const [holding, setHolding] = useState(false);
  const [notice, setNotice] = useState("");

  const ws = useRef<WebSocket | null>(null);
  const mic = useRef<Mic | null>(null);
  const player = useRef<Player | null>(null);
  const texts = useRef(new Map<string, { speaker: string; text: string }>());
  const open = useRef(false);                               // should microphone audio be sent
  const held = useRef(false);
  const heldSince = useRef(0);
  const releasing = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const closing = useRef(false);
  const tries = useRef(0);
  const retry = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const { holdToTalk } = opts;

  const send = useCallback((message: object) => {
    if (ws.current?.readyState === WebSocket.OPEN) ws.current.send(JSON.stringify(message));
  }, []);

  const connect = useCallback(async () => {
    const token = await getToken(true).catch(() => null);
    if (closing.current) return;
    const socket = new WebSocket(`${WS_BASE}/api/sessions/${id}/ws`);
    socket.binaryType = "arraybuffer";
    // Always the first message. Not in the address, which servers write to their logs.
    socket.onopen = () => socket.send(JSON.stringify({ type: "auth", token: token ?? "" }));
    ws.current = socket;

    socket.onmessage = (e) => {
      const p = player.current;
      if (!p) return;
      if (e.data instanceof ArrayBuffer) return p.audio(e.data);
      const m = JSON.parse(e.data);
      switch (m.type) {
        case "config": p.rate = m.sample_rate; tries.current = 0; setLink("live"); setNotice(""); setDeaf(""); setSilent("");
          if (!holdToTalk && !open.current) send({ type: "mute", on: true }); // a new line does not know
          break;
        case "state": setRoom(m); break;
        case "say": texts.current.set(`${m.turn}:${m.seq}`, { speaker: m.speaker, text: m.text }); p.sentence(m.turn, m.seq, m.text); break;
        case "say_end": p.end(m.turn); break;
        case "stop": p.stop(m.turn); setSpeaking(false); break;
        case "partial": case "final": setMine(m.text); setAnswered(m.type === "final"); setNotice(""); break;
        case "not_heard": setNotice("We couldn't hear that. Move closer to the microphone and try again."); break;
        case "hearing": setDeaf(m.ok ? "" : m.message); break;
        case "voice": setSilent(m.ok ? "" : m.message); break;
        case "floor_taken": held.current = open.current = false; setHolding(false); break;
        case "idle": closing.current = true; setLink("paused"); break;
        case "error": setNotice(m.message); closing.current = true; setLink("lost"); break;
        case "end": closing.current = true; setLink("ended"); break;
      }
    };
    socket.onclose = (e) => {
      if (ws.current !== socket) return;
      ws.current = null;
      player.current?.stop(Infinity);
      setSpeaking(false);
      setAnswered(false);
      if (holdToTalk) { held.current = open.current = false; setHolding(false); }
      if (closing.current) return;
      if (e.code === 4000) return setLink("elsewhere");
      if (e.code === 4410) return setLink("ended");
      if (e.code === 4404 || e.code === 4401 || tries.current >= 6) return setLink("lost");
      setLink("reconnecting");
      retry.current = setTimeout(() => void connect(), Math.min(6000, 500 * 2 ** tries.current++));
    };
  }, [id, holdToTalk, send]);

  /** Call from a click: opens sound, microphone and the line. */
  const join = useCallback(async (warm?: Mic) => {
    closing.current = false;
    tries.current = 0;
    setLink("connecting");
    if (!player.current) {
      const p = (player.current = new Player());
      p.onSentence = (turn, seq) => {
        const said = texts.current.get(`${turn}:${seq}`);
        if (said) setCaption(said);
        setSpeaking(true);
        setAnswered(false);
        setMine("");
        send({ type: "playing", turn, seq });
      };
      p.onDone = (turn) => { setSpeaking(false); send({ type: "played", turn }); };
    }
    await player.current.unlock();
    if (!mic.current) {
      mic.current = warm ?? new Mic();
      if (!warm) await mic.current.start();
    }
    mic.current.onChunk = (pcm) => {
      if (open.current && ws.current?.readyState === WebSocket.OPEN) ws.current.send(pcm);
    };
    open.current = !holdToTalk;
    setMutedState(false);
    await connect();
  }, [connect, holdToTalk, send]);

  const leave = useCallback(() => {
    closing.current = true;
    clearTimeout(retry.current);
    ws.current?.close();
    ws.current = null;
    mic.current?.stop();
    mic.current = null;
    player.current?.close();
    player.current = null;
  }, []);
  useEffect(() => leave, [leave]);

  const hearing = useCallback(() => mic.current?.level ?? 0, []);
  const setMuted = useCallback((off: boolean) => { open.current = !off; setMutedState(off); send({ type: "mute", on: off }); }, [send]);

  const hold = useCallback((down: boolean) => {
    if (held.current === down || (down && ws.current?.readyState !== WebSocket.OPEN)) return;
    held.current = down;
    setHolding(down);
    if (down) {
      heldSince.current = performance.now();
      clearTimeout(releasing.current);
      setMine("");
      setNotice("");
      send({ type: "hold", down: true }); // before any audio, so the server opens the turn first
      open.current = true;
    } else {
      // Keep sending for a moment: people let go on their last syllable. Not after a brush of the key,
      // which the server would then take for a wish to speak (BRUSH_SEC in backend/src/gd.py).
      releasing.current = setTimeout(() => { open.current = false; send({ type: "hold", down: false }); }, performance.now() - heldSince.current < 200 ? 0 : 250);
    }
  }, [send]);

  return { link, room, caption, speaking, mine, answered, deaf, silent, muted, holding, notice, join, leave, send, setMuted, hold, hearing };
}
