"use client";

import { Play, Square } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSample } from "@/components/VoiceSample";
import type { Experience, Language } from "@/lib/api";
import { COMPANIES, EXPERIENCE, LANGUAGES, PERSONAS, ROLES } from "@/lib/data";
import { ME, SETUP } from "../_data";
import { AppShell, Attach, Bubble, Bubbles, Button, CombField, Combobox, Label, LabStates, Seal, setLabName, Squiggle, Textarea, useFakeProgress, useLabName, useLabState } from "../_ui";
import { ApplicationForm, focusFirst } from "./_parts";

const STATES = ["filled", "blank", "reading", "marked", "preparing", "failed"] as const;
type State = (typeof STATES)[number];
const ASK = { company: "Which company? Fill this in.", role: "Which role? Fill this in.", name: "Your name, please." };

export default function InterviewSetup() {
  const state = useLabState(STATES);
  const signed = useLabName() || ME.full_name;
  // a new lab state is a fresh copy of the form
  return <AppShell><FormA key={state} state={state} signed={signed} /><LabStates states={STATES} /></AppShell>;
}

function FormA({ state, signed }: { state: State; signed: string }) {
  const router = useRouter();
  const blank = state === "blank" || state === "reading" || state === "marked";
  const [typed, setEntry] = useState<{ company: string; role: string; name: string | null }>({ company: blank ? "" : SETUP.interview.company, role: blank ? "" : SETUP.interview.role, name: state === "marked" ? "" : null });
  const entry = { ...typed, name: typed.name ?? signed.slice(0, 20) }; // the name on the admit card, until it is changed here
  const [marked, setMarked] = useState(state === "marked");
  const [experience, setExperience] = useState<Experience>("fresher");
  const [language, setLanguage] = useState<Language>(SETUP.interview.language);
  const [persona, setPersona] = useState<string>(blank ? "priya" : SETUP.interview.persona);
  const [length, setLength] = useState<"quick" | "full">(blank ? "quick" : "full");
  const [resume, setResume] = useState<string | null>(blank ? null : ME.resume?.file_name ?? null);
  const [reading, setReading] = useState(state === "reading");
  const [wrongFile, setWrongFile] = useState(false);
  const [overleaf, setOverleaf] = useState(false);
  const [jd, setJd] = useState("");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(state === "failed");
  const { playing, toggle } = useSample();
  const pct = useFakeProgress(sending, 2600, () => router.push("/lab/admit/session"));
  const reader = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(reader.current), []);

  const field = (key: keyof typeof entry) => ({
    id: `a-${key}`, value: entry[key], error: marked && !entry[key].trim() ? ASK[key] : undefined,
    onChange: (e: { target: { value: string } }) => setEntry((now) => ({ ...now, [key]: e.target.value })),
  });

  const attach = (file: File) => {
    const known = /\.(pdf|docx)$/i.test(file.name);
    setWrongFile(!known);
    if (!known) return;
    setReading(true);
    reader.current = setTimeout(() => {
      setReading(false);
      setResume(file.name);
      setEntry((now) => ({ ...now, role: now.role || ME.resume?.suggested_role || "" })); // the resume suggests a role
    }, 3000);
  };

  const submit = () => {
    const empty = (["company", "role", "name"] as const).find((key) => !entry[key].trim());
    setMarked(Boolean(empty));
    if (empty) return focusFirst("a", empty);
    setFailed(false);
    setLabName(entry.name);
    setSending(true);
  };

  return (
    <ApplicationForm letter="A" hi="अभ्यास साक्षात्कार के लिए आवेदन" title="Application for a practice interview" name={entry.name} reading={reading}
      intro={<p>Only entries 1, 2 and 3 must be filled in. The rest can stay as they are.</p>}
      declaration="I know that the interviewer is an AI, and so is the voice. Next: a quick check of the microphone."
      busyLabel="Preparing your questions" progress={state === "preparing" ? 62 : pct ?? undefined}
      error={failed ? "We couldn't prepare your questions. The form is as you left it, so try again." : undefined} onSubmit={submit}>
      <div className="form-row"><Combobox no={1} hi="कंपनी" label="Company" options={COMPANIES} maxLength={80} placeholder="e.g. Infosys" {...field("company")} /></div>
      <div className="form-row"><Combobox no={2} hi="पद" label="Role" options={ROLES} maxLength={80} placeholder="e.g. Backend Engineer" {...field("role")} /></div>
      <div className="form-row"><CombField no={3} hi="नाम" label="Name" {...field("name")} autoComplete="name" /></div>
      <div className="form-row">
        <Label no={4} hi="अनुभव" id="a-experience">Experience</Label>
        <Bubbles labelledBy="a-experience" value={experience} onChange={setExperience} options={EXPERIENCE} caption="Darken one circle." />
      </div>
      <div className="form-row">
        <Label no={5}>Resume, optional</Label>
        <div className="pt-2">
          <Attach fileName={resume} reading={reading} onPick={attach} onRemove={() => setResume(null)} hint="PDF or DOCX, so they can ask about your own work." />
          {wrongFile && !reading && <p className="field__error" role="alert">That file is not a PDF or a DOCX.</p>}
        </div>
      </div>
      <div className="form-row overleaf">
        {overleaf
          ? <Textarea no={6} label="Job description, optional" hint="The questions will follow it." maxLength={20000} autoFocus value={jd} onChange={(e) => setJd(e.target.value)} placeholder="Paste it here." />
          : <><Label no={6}>Job description, optional</Label><div><Button variant="quiet" onClick={() => setOverleaf(true)}>Use the space overleaf</Button></div></>}
      </div>
      <div className="form-row">
        <Label no={7} hi="माध्यम" id="a-medium">Medium</Label>
        <Bubbles labelledBy="a-medium" value={language} onChange={setLanguage} options={LANGUAGES} />
      </div>
      <div className="form-row">
        <Label no={8} hi="पैनल" id="a-panel">Panel member (AI)</Label>
        <div role="radiogroup" aria-labelledby="a-panel">
          {PERSONAS.map((p, i) => (
            <div key={p.id} className="panel-row">
              <Bubble letter={"ABCD"[i]} name="a-panel" value={p.id} checked={persona === p.id} onChange={setPersona} className="min-w-0 flex-1 gap-3.5 py-3">
                <span className="flex items-center gap-4">
                  <Seal name={p.name} size={64} className="max-sm:hidden" />
                  <span className="min-w-0">
                    <span className="block">{p.name}</span>
                    <span className="bubble__note">{p.title} · {p.place}</span>
                    <span className="bubble__note text-[var(--print)]">{p.style}</span>
                  </span>
                </span>
              </Bubble>
              <span className="grid shrink-0 justify-items-end">
                <Button variant="quiet" size="sm" aria-label={playing === p.id ? `Stop ${p.name}` : `Hear ${p.name}`} onClick={() => toggle(p.id, language)}>
                  {playing === p.id ? <><Square size={13} fill="currentColor" aria-hidden />Stop</> : <><Play size={13} fill="currentColor" aria-hidden />Hear</>}
                </Button>
                {playing === p.id && <Squiggle active className="h-5 w-16" />}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="form-row">
        <Label no={9} hi="अवधि" id="a-length">Length</Label>
        <Bubbles labelledBy="a-length" layout="stack" value={length} onChange={setLength} options={[
          { value: "quick", label: "Quick, about 6 minutes", note: "Intro, Technical, Behavioural, Wrap-up" },
          { value: "full", label: "Full, about 45 minutes", note: "Intro, Technical, Behavioural, DSA, Project, Wrap-up. The DSA round is for coding roles." },
        ]} className="gap-2" />
      </div>
    </ApplicationForm>
  );
}
