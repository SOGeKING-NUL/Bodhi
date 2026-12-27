"use client";

import { useEffect, useState } from "react";
import { Timer } from "@/components/cabin/ui";
import type { RoomState } from "@/lib/live";

/** The server's clock is the real one; this only keeps it moving between updates. It ticks by itself, so the room does not render every second. */
export function Clock({ room, running, of }: { room: RoomState; running: boolean; of?: string }) {
  const [seconds, setSeconds] = useState(room.elapsed);
  useEffect(() => setSeconds(room.elapsed), [room]);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [running]);
  return <Timer seconds={seconds} of={of} label="Time so far" />;
}
