"use client";

import { Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Experience, Language } from "@/lib/api";
import { COMPANIES, EXPERIENCE, LANGUAGES, ROLES } from "@/lib/data";
import { INTERVIEW_SETUP, isCodingRole, LENGTHS, ME, ROUNDS, roundsOf, SPOKEN, type InterviewSetup as Setup } from "../_data";
import { AppShell, Combobox, FileDrop, LabStates, Nameplate, PEOPLE, Segmented, Shelf, TextArea, TextField, toast, useLabState, type InterviewerId } from "../_ui";
import { keep, useChoices } from "../session/choices";
import { End, Group, Panel, Part, useSetup } from "./_parts";

const STATES = ["ready", "no-resume", "reading", "bad-file", "job-description", "busy", "error"] as const;
type View = (typeof STATES)[number];
const RESUME = ME.resume?.file_name;

function SetupForm({ view, setup: SETUP }: { view: View; setup: Setup }) {
  const [company, setCompany] = useState(SETUP.company);
  const [role, setRole] = useState(SETUP.role);
  const [name, setName] = useState(SETUP.name);
  const [experience, setExperience] = useState<Experience>(SETUP.experience);
  const [resume, setResume] = useState(view === "no-resume" || view === "bad-file" ? undefined : RESUME);
  const [reading, setReading] = useState(view === "reading");
  const [fileError, setFileError] = useState(view === "bad-file" ? "That file is not a PDF or DOCX. Choose one of those, or carry on without a resume." : "");
  const [jd, setJd] = useState(view === "job-description" ? INTERVIEW_SETUP.jd : "");
  const [jdOpen, setJdOpen] = useState(view === "job-description");
  const [language, setLanguage] = useState<Language>(SETUP.language);
  const [persona, setPersona] = useState<InterviewerId>(SETUP.persona);
  const [length, setLength] = useState<"quick" | "full">(SETUP.quick ? "quick" : "full");
  const [checked, setChecked] = useState(false);
  const reader = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(reader.current), []);

  const missing = { company: !company.trim(), role: !role.trim(), name: !name.trim() };
  const run = useSetup("/lab/cabin/session", view === "busy" || view === "error" ? view : undefined, () => {
    setChecked(true);
    if (Object.values(missing).some(Boolean)) return false;
    keep({ interview: { company: company.trim(), role: role.trim(), name: name.trim(), experience, language, persona, quick: length === "quick" } });
    return true;
  });

  const rounds = roundsOf({ quick: length === "quick", role });

  const take = (file: File) => {
    if (!/\.(pdf|docx)$/i.test(file.name)) return setFileError("That file is not a PDF or DOCX. Choose one of those, or carry on without a resume.");
    setFileError("");
    setResume(file.name);
    setReading(true);
    reader.current = setTimeout(() => {
      setReading(false);
      setRole((r) => r || ME.resume?.suggested_role || ""); // the resume suggests a role, and never overwrites one
      setName((n) => n || ME.full_name);
    }, 3200);
  };
  const remove = () => {
    const was = resume;
    setResume(undefined);
    toast("Resume removed", { label: "Undo", run: () => setResume(was) });
  };

  return (
    <Panel onSubmit={run.submit}>
      <Part title="The role">
        <div className="s-pair">
          <Combobox label="Company" options={COMPANIES} maxLength={80} placeholder="Infosys" value={company} onChange={(e) => setCompany(e.target.value)} error={checked && missing.company ? "Type the company you are preparing for." : undefined} />
          <Combobox label="Role" options={ROLES} maxLength={80} placeholder="Backend Engineer" value={role} onChange={(e) => setRole(e.target.value)} error={checked && missing.role ? "Type the role you are applying for." : undefined} />
        </div>
      </Part>

      <Part title="You">
        <TextField label="Your name" maxLength={60} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} error={checked && missing.name ? "Type your name, so your interviewer can use it." : undefined} />
        <Group label="Experience"><Segmented full className="w-full" label="Experience" options={EXPERIENCE} value={experience} onChange={setExperience} /></Group>
        <FileDrop label="Resume" note="optional, so they can ask about it" fileName={resume} reading={reading} error={fileError} onFile={take} onRemove={remove} />
        <div className="relative">
          <button type="button" className="s-more" aria-expanded={jdOpen} aria-controls="jd" onClick={() => setJdOpen(!jdOpen)}>
            <Plus aria-hidden />{jdOpen ? "Hide the job description" : jd ? "Show the job description" : "Add the job description"}
          </button>
          <div id="jd" className="s-fold" data-open={jdOpen ? "" : undefined}>
            <div><TextArea label="Job description" note="optional" maxLength={20000} placeholder="Paste it here and the questions will follow it." value={jd} onChange={(e) => setJd(e.target.value)} /></div>
          </div>
        </div>
      </Part>

      <Part title="The interview">
        <Group label="Language"><Segmented label="Language" options={LANGUAGES} value={language} onChange={setLanguage} /></Group>
        <div className="grid gap-1.5">
          <p className="s-label" aria-hidden>Interviewer</p>
          <Shelf value={persona} onChange={setPersona} language={language} />
        </div>
        <Group label="Length">
          <Segmented full className="w-full" label="Length" options={LENGTHS} value={length} onChange={setLength} />
          <ol className="s-rounds" aria-label="Rounds, in order">
            {ROUNDS.map((r) => <li key={r.id} data-off={rounds.includes(r) ? undefined : ""}><Nameplate name={r.label} /></li>)}
          </ol>
          <p className="c-small c-faint">{length === "quick" ? "No coding round in a quick interview." : isCodingRole(role) ? "DSA is a live coding round." : "No coding round for this role."}</p>
        </Group>
      </Part>

      <End run={run} busyLabel="Preparing your questions" blocked={reading}>
        <span><strong>{PEOPLE[persona].name}</strong>, {SPOKEN[language]}, about {length === "quick" ? 6 : 45} minutes. <span className="s-next">Next, a quick check of your microphone.</span></span>
      </End>
    </Panel>
  );
}

export default function InterviewSetup() {
  const view = useLabState(STATES);
  const last = useChoices().interview; // what you set up a moment ago, so "Practise again" starts from it
  return (
    <AppShell>
      <div className="c-stage">
        <div className="c-col">
          <h1 className="c-title mt-8 sm:mt-12">Set up your interview</h1>
          <SetupForm key={`${view}${last ? " again" : ""}`} view={view} setup={last ?? INTERVIEW_SETUP} />
        </div>
      </div>
      <LabStates states={STATES} />
    </AppShell>
  );
}
