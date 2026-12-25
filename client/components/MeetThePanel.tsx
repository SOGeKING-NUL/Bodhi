"use client";

import { Square, Volume2 } from "lucide-react";
import { useState } from "react";
import type { Language } from "@/lib/api";
import { LANGUAGES, PERSONAS } from "@/lib/data";
import { PersonOrb } from "./ui";
import { useSample } from "./VoiceSample";

/** The product is a voice, so the landing page lets you hear it. */
export function MeetThePanel() {
  const [language, setLanguage] = useState<Language>("en");
  const { playing, toggle } = useSample();
  return (
    <section aria-label="Hear the interviewers">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-medium">Hear who you will be talking to</h2>
        <div className="flex gap-1">
          {LANGUAGES.map((l) => (
            <button key={l.value} onClick={() => setLanguage(l.value)} aria-pressed={language === l.value}
              className="min-h-9 rounded-full px-3 pt-1 text-bodhi-muted transition-colors hover:text-bodhi-ink aria-pressed:bg-bodhi-sunk aria-pressed:text-bodhi-ink">
              {l.label}
            </button>
          ))}
        </div>
      </div>
      <ul className="divide-y divide-bodhi-line border-y border-bodhi-line">
        {PERSONAS.map((p) => {
          const on = playing === p.id;
          return (
            <li key={p.id}>
              <button onClick={() => toggle(p.id, language)} className="group flex w-full items-center gap-4 py-4 text-left">
                <PersonOrb hue={p.hue} speaking={on} className="size-14" />
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-medium">{p.name}</span>
                  <span className="block text-bodhi-muted">{p.title}. {p.style}</span>
                </span>
                <span className="grid size-11 shrink-0 place-items-center rounded-full border border-bodhi-line bg-bodhi-surface text-bodhi-clay-strong transition-colors group-hover:border-bodhi-clay-strong">
                  {on ? <Square className="size-4 fill-current" aria-hidden /> : <Volume2 className="size-5" aria-hidden />}
                  <span className="sr-only">{on ? "Stop" : `Play ${p.name}'s voice`}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
