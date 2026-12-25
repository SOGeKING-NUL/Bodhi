"use client";

import { useEffect, useRef, useState } from "react";
import type { Language } from "@/lib/api";

/** One sample at a time, whoever asks for it. */
export function useSample() {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState("");

  useEffect(() => () => audio.current?.pause(), []);

  const toggle = (persona: string, language: Language) => {
    audio.current?.pause();
    if (playing === persona) return setPlaying("");
    const a = (audio.current = new Audio(`/voices/${persona}-${language}.mp3`));
    a.onended = () => setPlaying("");
    setPlaying(persona);
    a.play().catch(() => setPlaying(""));
  };
  return { playing, toggle };
}
