"use client";

import { Check, RefreshCw } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import { Segmented, TableScene, TextField } from "@/components/cabin/ui";
import { Frame } from "@/components/Frame";
import { End, Group, Panel, Part, useSetup } from "@/components/setup/parts";
import { createDiscussion, getMe, updateMe, type Language } from "@/lib/api";
import { LANGUAGES, SPOKEN, TOPICS } from "@/lib/data";

const SHOWN = 5;
const MINUTES = [5, 8, 12].map((m) => ({ value: String(m), label: `${m} minutes` }));

function SetupForm() {
  const [topic, setTopic] = useState("");
  const [order, setOrder] = useState(TOPICS);
  const [turn, setTurn] = useState(0);
  const [name, setName] = useState("");
  const [minutes, setMinutes] = useState("8");
  const [language, setLanguage] = useState<Language>("en");
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    setOrder([...TOPICS].sort(() => Math.random() - 0.5)); // after the first paint, because the server would shuffle differently
    getMe().then((m) => setName((n) => n || m.full_name), () => {}); // the form works without it
  }, []);

  const missing = { topic: topic.trim().length < 4, name: !name.trim() };
  const run = useSetup(
    () => { setChecked(true); return !missing.topic && !missing.name; },
    async () => {
      const made = await createDiscussion({ name: name.trim(), topic: topic.trim(), minutes: Number(minutes), language });
      updateMe({ full_name: name.trim() }).catch(() => {}); // remembered for next time, not worth waiting for
      return made;
    },
  );
  const shown = Array.from({ length: SHOWN }, (_, i) => order[(turn * SHOWN + i) % order.length]);

  return (
    <Panel onSubmit={run.submit}>
      <div className="s-part s-table">
        <TableScene peers={["kabir", "meera", "aarav"]} labels={false} youLit />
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
  return (
    <Frame>
      <div className="c-stage">
        <div className="c-col">
          <h1 className="c-title mt-8 sm:mt-12">Set up a group discussion</h1>
          <SetupForm />
        </div>
      </div>
    </Frame>
  );
}
