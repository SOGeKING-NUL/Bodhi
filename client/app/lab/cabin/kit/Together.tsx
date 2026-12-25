"use client";

import { useState } from "react";
import type { Language } from "@/lib/api";
import { COMPANIES, LANGUAGES } from "@/lib/data";
import { Button, Caption, Combobox, DeskScene, INTERVIEWERS, LevelDots, PEOPLE, ProgressButton, Segmented, TextField, type InterviewerId } from "../_ui";
import { Chapter } from "./parts";

const HELLO: Record<Language, (you: string, me: string, company: string) => string> = {
  en: (you, me, company) => `Hi ${you}, I'm ${me}. Tell me about yourself, and why you want to join ${company}.`,
  hinglish: (you, me, company) => `Hi ${you}, main ${me} hoon. Apne baare mein bataiye, aur aap ${company} kyun join karna chahte hain?`,
  hi: (you, me, company) => `नमस्ते ${you}, मैं ${me} हूँ। अपने बारे में बताइए, और आप ${company} से क्यों जुड़ना चाहते हैं?`,
};

export function Together() {
  const [name, setName] = useState("Nikhil");
  const [company, setCompany] = useState("Infosys");
  const [language, setLanguage] = useState<Language>("en");
  const [who, setWho] = useState<InterviewerId>("priya");
  const [stage, setStage] = useState<"setup" | "speaking" | "listening">("setup");
  const [take, setTake] = useState(0);
  const reset = () => { setStage("setup"); setTake(take + 1); };

  return (
    <Chapter id="together" title="Together" note="The parts at work. Change anything on the left, press Continue, and see who is across the desk.">
      <div className="c-panel pk-together">
        <div className="pk-together-form">
          <TextField label="Your name" value={name} onChange={(e) => setName(e.target.value)} />
          <Combobox label="Company" options={COMPANIES} value={company} onChange={(e) => setCompany(e.target.value)} />
          <div className="c-field"><p className="c-small c-muted">Language</p><Segmented label="Language" options={LANGUAGES} value={language} onChange={setLanguage} full /></div>
          <div className="c-field"><p className="c-small c-muted">Interviewer</p><Segmented label="Interviewer" options={INTERVIEWERS.map((id) => ({ value: id, label: PEOPLE[id].first }))} value={who} onChange={setWho} full /></div>
          <div className="mt-2">
            {stage === "setup" ? <ProgressButton key={take} wide size="lg" busyLabel="Preparing your questions" duration={1600} onDone={() => setStage("speaking")}>Continue</ProgressButton>
              : <Button kind="secondary" size="lg" wide onClick={reset}>Set up again</Button>}
          </div>
        </div>
        <div className="pk-together-room">
          <DeskScene who={who} crop="close" present={stage !== "setup"} state={stage === "setup" ? "idle" : stage} />
          <div className="pk-together-words">
            {stage === "setup" ? <p className="c-muted">The chair is empty. They come in when you press Continue.</p>
              : <Caption speaker={PEOPLE[who].first} text={HELLO[language](name.trim() || "there", PEOPLE[who].first, company.trim() || "us")} />}
          </div>
          <div className="pk-together-foot">
            {stage === "speaking" && <Button kind="quiet" size="sm" onClick={() => setStage("listening")}>Answer</Button>}
            {stage === "listening" && <span className="c-row-live">Listening to you <LevelDots level={0.7} /></span>}
          </div>
        </div>
      </div>
    </Chapter>
  );
}
