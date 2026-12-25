"use client";

import { useRouter } from "next/navigation";
import { useState, type CSSProperties } from "react";
import type { Language } from "@/lib/api";
import { LANGUAGES, TOPICS } from "@/lib/data";
import { ME, SETUP } from "../_data";
import { AppShell, Bubbles, Button, CombField, Label, LabStates, Pin, setLabName, Textarea, Tick, useFakeProgress, useLabName, useLabState } from "../_ui";
import { ApplicationForm, focusFirst } from "../interview/_parts";

const STATES = ["filled", "blank", "marked", "preparing", "failed"] as const;
type State = (typeof STATES)[number];
const ON_BOARD = 5;
const TILT = [-1.2, 0.8, -0.5, 0.7, -0.8];

export default function DiscussionSetup() {
  const state = useLabState(STATES);
  const signed = useLabName() || ME.full_name;
  return <AppShell><FormB key={state} state={state} signed={signed} /><LabStates states={STATES} /></AppShell>;
}

function FormB({ state, signed }: { state: State; signed: string }) {
  const router = useRouter();
  const blank = state === "blank" || state === "marked";
  const [topic, setTopic] = useState(blank ? "" : SETUP.gd.topic);
  const [from, setFrom] = useState(0);
  const [typedName, setName] = useState<string | null>(state === "marked" ? "" : null);
  const name = typedName ?? signed.slice(0, 20); // the name on the admit card, until it is changed here
  const [minutes, setMinutes] = useState(String(SETUP.gd.minutes));
  const [language, setLanguage] = useState<Language>(SETUP.gd.language);
  const [marked, setMarked] = useState(state === "marked");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(state === "failed");
  const pct = useFakeProgress(sending, 2200, () => router.push("/lab/admit/gd"));

  const noTopic = topic.trim().length < 4, noName = !name.trim();
  const submit = () => {
    setMarked(noTopic || noName);
    if (noTopic || noName) return focusFirst("b", noTopic ? "topic" : "name");
    setFailed(false);
    setLabName(name);
    setSending(true);
  };

  return (
    <ApplicationForm letter="B" hi="समूह चर्चा में सीट के लिए अनुरोध" title="Request for a seat in a group discussion" name={name}
      intro={
        <div className="grid items-center gap-x-8 gap-y-4 border border-[var(--form)] p-4 sm:grid-cols-[auto_1fr] sm:p-5">
          <span className="keycap justify-self-start" aria-hidden>Space</span>
          <p>You sit with three other candidates and a moderator, all AI. <strong>Hold the space bar to speak</strong>, or the button on a phone, and let go when you are done. Holding it while someone else is talking cuts them off, so choose your moment.</p>
        </div>
      }
      declaration="I know that the moderator and the other candidates are AI. Next: a quick check of the microphone."
      busyLabel="Getting the room ready" progress={state === "preparing" ? 48 : pct ?? undefined}
      error={failed ? "We couldn't get the room ready. The form is as you left it, so try again." : undefined} onSubmit={submit}>
      <div className="form-row">
        <Textarea id="b-topic" no={1} hi="विषय" label="Topic" rows={2} maxLength={200} className="[&>textarea]:min-h-16 [&>textarea]:resize-none" placeholder="Type your own, or take one from the notice board." value={topic}
          onChange={(e) => setTopic(e.target.value.replace(/\n/g, " "))} error={marked && noTopic ? "What shall we discuss? Pick or write a topic." : undefined} />
      </div>
      <div className="border-b border-[var(--form-rule)]">
        <div className="flex flex-wrap items-center justify-between gap-x-6 px-4 pt-1">
          <Label id="b-board">From the notice board</Label>
          <Button variant="quiet" size="sm" className="my-1" onClick={() => setFrom((n) => (n + ON_BOARD) % TOPICS.length)}>Show other topics</Button>
        </div>
        <ul className="board" aria-labelledby="b-board">
          {TOPICS.slice(from, from + ON_BOARD).map((t, i) => (
            <li key={t}>
              <button type="button" className="notice" aria-pressed={topic === t} style={{ "--tilt": `${TILT[i]}deg`, "--wait": from ? `${i * 30}ms` : undefined } as CSSProperties} onClick={() => setTopic(t)}>
                <Pin size={18} className="notice__pin" />{t}{topic === t && <Tick draw size={20} />}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="form-row"><CombField id="b-name" no={2} hi="नाम" label="Name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} error={marked && noName ? "Your name, please." : undefined} /></div>
      <div className="form-row">
        <Label no={3} hi="अवधि" id="b-length">Length</Label>
        <Bubbles labelledBy="b-length" value={minutes} onChange={setMinutes} options={["5", "8", "12"].map((m) => ({ value: m, label: `${m} minutes` }))} caption="Darken one circle." />
      </div>
      <div className="form-row">
        <Label no={4} hi="माध्यम" id="b-medium">Medium</Label>
        <Bubbles labelledBy="b-medium" value={language} onChange={setLanguage} options={LANGUAGES} />
      </div>
    </ApplicationForm>
  );
}
