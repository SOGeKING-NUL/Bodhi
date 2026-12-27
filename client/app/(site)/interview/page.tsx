"use client";

import { Plus } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Combobox, FileDrop, Nameplate, PEOPLE, Segmented, Shelf, TextArea, TextField, type InterviewerId } from "@/components/cabin/ui";
import { Frame } from "@/components/Frame";
import { End, Group, Panel, Part, useSetup } from "@/components/setup/parts";
import { useResume } from "@/components/setup/useResume";
import { createInterview, getMe, updateMe, type Experience, type Language, type Me } from "@/lib/api";
import { COMPANIES, EXPERIENCE, LANGUAGES, ROLES, ROUNDS, SPOKEN } from "@/lib/data";

const LENGTHS = [{ value: "quick", label: "Quick, about 6 minutes" }, { value: "full", label: "Full, about 45 minutes" }] as const;

function SetupForm() {
  const [me, setMe] = useState<Me | null>(null);
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [name, setName] = useState("");
  const [experience, setExperience] = useState<Experience>("fresher");
  const [jd, setJd] = useState("");
  const [jdOpen, setJdOpen] = useState(false);
  const [language, setLanguage] = useState<Language>("en");
  const [persona, setPersona] = useState<InterviewerId>("priya");
  const [length, setLength] = useState<"quick" | "full">("quick");
  const [checked, setChecked] = useState(false);

  /** What we know about them fills the form in, and never overwrites a name or a role that was typed. */
  const know = useCallback((m: Me) => {
    setMe(m);
    setName((n) => n || m.full_name);
    setRole((r) => r || m.resume?.suggested_role || "");
    if (m.experience) setExperience(m.experience);
  }, []);
  useEffect(() => { getMe().then(know, () => {}); }, [know]); // the form works without it
  const { use: withResume, ...resume } = useResume(me, know);

  const missing = { company: !company.trim(), role: !role.trim(), name: !name.trim() };
  const quick = length === "quick";
  const run = useSetup(
    () => { setChecked(true); return !Object.values(missing).some(Boolean); },
    async () => {
      const made = await createInterview({ name: name.trim(), company: company.trim(), role: role.trim(), experience, language, persona, jd, quick, use_resume: withResume });
      updateMe({ full_name: name.trim(), experience }).catch(() => {}); // remembered for next time, not worth waiting for
      return made;
    },
  );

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
        <FileDrop label="Resume" note="optional, so they can ask about it" {...resume} />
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
            {ROUNDS.map((r) => <li key={r.id} data-off={quick && !r.quick ? "" : undefined}><Nameplate name={r.label} /></li>)}
          </ol>
          <p className="c-small c-faint">{quick ? "No coding round in a quick interview." : "DSA is a live coding round. It only comes up for coding roles."}</p>
        </Group>
      </Part>

      <End run={run} busyLabel="Preparing your questions" blocked={resume.reading}>
        <span><strong>{PEOPLE[persona].name}</strong>, {SPOKEN[language]}, about {quick ? 6 : 45} minutes. <span className="s-next">Next, a quick check of your microphone.</span></span>
      </End>
    </Panel>
  );
}

export default function InterviewSetup() {
  return (
    <Frame>
      <div className="c-stage">
        <div className="c-col">
          <h1 className="c-title mt-8 sm:mt-12">Set up your interview</h1>
          <SetupForm />
        </div>
      </div>
    </Frame>
  );
}
