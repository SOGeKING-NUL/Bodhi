"use client";

import { Check, RefreshCw } from "lucide-react";
import { useState, type CSSProperties } from "react";
import type { Language } from "@/lib/api";
import { LANGUAGES, TOPICS } from "@/lib/data";
import { DISCUSSION_MINUTES, DISCUSSION_SETUP, SPOKEN, type DiscussionSetup as Setup } from "../_data";
import { AppShell, LabStates, Segmented, TableScene, TextField, useLabState } from "../_ui";
import { End, Group, Panel, Part, useSetup } from "../interview/_parts";
import { keep, useChoices } from "../session/choices";

const STATES = ["ready", "no-topic", "busy", "error"] as const;
const SHOWN = 5;
const MINUTES = DISCUSSION_MINUTES.map((m) => ({ value: String(m), label: `${m} minutes` }));

function SetupForm({ view, setup: SETUP }: { view: (typeof STATES)[number]; setup: Setup }) {
  const [topic, setTopic] = useState(view === "no-topic" ? "" : SETUP.topic);
  const [turn, setTurn] = useState(0);
  const [name, setName] = useState(SETUP.name);
  const [minutes, setMinutes] = useState(String(SETUP.minutes));
  const [language, setLanguage] = useState<Language>(SETUP.language);
  const [checked, setChecked] = useState(false);

  const missing = { topic: topic.trim().length < 4, name: !name.trim() };
  const run = useSetup("/lab/cabin/gd", view === "busy" || view === "error" ? view : undefined, () => {
    setChecked(true);
    if (missing.topic || missing.name) return false;
    keep({ discussion: { peers: SETUP.peers, topic: topic.trim(), name: name.trim(), minutes: Number(minutes), language } });
    return true;
  });
  const shown = Array.from({ length: SHOWN }, (_, i) => TOPICS[(turn * SHOWN + i) % TOPICS.length]);

  return (
    <Panel onSubmit={run.submit}>
      <div className="s-part s-table">
        <TableScene peers={SETUP.peers} labels={false} youLit />
        <div>
          <p>Three other candidates and a moderator, as in a placement round. The chair in the light is yours.</p>
          <p className="c-muted"><span className="c-fine">Hold the space bar to speak</span><span className="c-coarse">Hold a button to speak</span>, and let go when you are done. You can try it in the check.</p>
        </div>
      </div>

      <Part title="The topic">
        <TextField label="What will you discuss?" maxLength={200} placeholder="Type your own, or pick one below" value={topic} onChange={(e) => setTopic(e.target.value)} error={checked && missing.topic ? "Type a topic, or pick one below." : undefined} />
        <div className="-mt-2">
          <div className="s-topics-top">
            <p className="s-label">Or pick one</p>
            <button type="button" className="c-btn s-shuffle -mr-3.5" data-kind="quiet" data-size="sm" onClick={() => setTurn(turn + 1)} style={{ "--turn": turn } as CSSProperties}>
              <span className="c-btn-label"><RefreshCw aria-hidden />Show other topics</span>
            </button>
          </div>
          <ul className="s-topics">
            {shown.map((t, i) => (
              <li key={t}><button type="button" className="s-topic" aria-pressed={topic === t} onClick={() => setTopic(t)} style={{ "--i": i } as CSSProperties}><span>{t}</span><Check aria-hidden /></button></li>
            ))}
          </ul>
        </div>
      </Part>

      <Part title="You and the room">
        <TextField label="Your name" maxLength={60} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} error={checked && missing.name ? "Type your name, so the others can use it." : undefined} />
        <div className="s-choices">
          <Group label="Length"><Segmented label="Length" options={MINUTES} value={minutes} onChange={setMinutes} /></Group>
          <Group label="Language"><Segmented label="Language" options={LANGUAGES} value={language} onChange={setLanguage} /></Group>
        </div>
      </Part>

      <End run={run} busyLabel="Getting the room ready">
        <span><strong>Five at the table</strong>, {SPOKEN[language]}, {minutes} minutes. <span className="s-next">Next, a quick check of your microphone.</span></span>
      </End>
    </Panel>
  );
}

export default function DiscussionSetup() {
  const view = useLabState(STATES);
  const last = useChoices().discussion;
  return (
    <AppShell>
      <div className="c-stage">
        <div className="c-col">
          <h1 className="c-title mt-8 sm:mt-12">Set up a group discussion</h1>
          <SetupForm key={`${view}${last ? " again" : ""}`} view={view} setup={last ?? DISCUSSION_SETUP} />
        </div>
      </div>
      <LabStates states={STATES} />
    </AppShell>
  );
}
