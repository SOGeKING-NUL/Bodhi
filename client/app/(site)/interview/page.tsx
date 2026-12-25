"use client";

import { FileText, Square, Volume2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button, Choice, Field, inputClass, Page, PersonOrb, Problem } from "@/components/ui";
import { useSample } from "@/components/VoiceSample";
import { createInterview, deleteResume, getMe, updateMe, uploadResume, type Experience, type Language, type Me } from "@/lib/api";
import { COMPANIES, EXPERIENCE, LANGUAGES, PERSONAS, ROLES } from "@/lib/data";

export default function InterviewSetup() {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [experience, setExperience] = useState<Experience>("fresher");
  const [language, setLanguage] = useState<Language>("en");
  const [persona, setPersona] = useState<string>("priya");
  const [quick, setQuick] = useState<"quick" | "full">("quick");
  const [jd, setJd] = useState("");
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const { playing, toggle } = useSample();

  useEffect(() => {
    getMe().then((m) => {
      setMe(m);
      setName((n) => n || m.full_name);
      setRole((r) => r || m.resume?.suggested_role || "");
      if (m.experience) setExperience(m.experience);
    }, () => {}); // the form works without it
  }, []);

  const upload = async (f?: File) => {
    if (!f) return;
    setUploading(true);
    setError("");
    try {
      const m = await uploadResume(f);
      setMe(m);
      setName((n) => n || m.full_name);
      setRole((r) => r || m.resume?.suggested_role || "");
      if (m.experience) setExperience(m.experience);
    } catch (e) {
      setError((e as Error).message);
    }
    setUploading(false);
    if (file.current) file.current.value = "";
  };

  const start = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { id } = await createInterview({ name, company, role, experience, language, persona, jd, quick: quick === "quick", use_resume: true });
      updateMe({ full_name: name, experience }).catch(() => {}); // remembered for next time, not worth waiting for
      router.push(`/session/${id}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <Page wide>
      <h1 className="mt-6 font-serif text-5xl tracking-[-0.02em]">Set up your interview</h1>
      <form onSubmit={start} className="mt-9 grid gap-x-14 gap-y-10 lg:grid-cols-2">
        <div className="space-y-7">
          <div className="grid gap-7 sm:grid-cols-2">
            <Field label="Company">{(id) => <><input id={id} className={inputClass} list="companies" required maxLength={80} autoComplete="off" placeholder="e.g. Infosys" value={company} onChange={(e) => setCompany(e.target.value)} /><datalist id="companies">{COMPANIES.map((c) => <option key={c} value={c} />)}</datalist></>}</Field>
            <Field label="Role">{(id) => <><input id={id} className={inputClass} list="roles" required maxLength={80} autoComplete="off" placeholder="e.g. Backend Engineer" value={role} onChange={(e) => setRole(e.target.value)} /><datalist id="roles">{ROLES.map((r) => <option key={r} value={r} />)}</datalist></>}</Field>
          </div>
          <Field label="Your name">{(id) => <input id={id} className={inputClass} required maxLength={60} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />}</Field>
          <Choice label="Experience" value={experience} options={EXPERIENCE} onChange={setExperience} />

          <div>
            <p className="mb-1.5 font-medium">Resume <span className="font-normal text-bodhi-muted">optional, so they can ask about your own work</span></p>
            <input ref={file} type="file" accept=".pdf,.docx" className="sr-only" id="resume" onChange={(e) => upload(e.target.files?.[0])} disabled={uploading} />
            {me?.resume ? (
              <div className="flex min-h-12 items-center gap-3 rounded-xl border border-bodhi-line bg-bodhi-surface py-1 pl-4 pr-1.5">
                <FileText className="size-5 shrink-0 text-bodhi-muted" aria-hidden />
                <span className="min-w-0 flex-1 truncate">{uploading ? "Reading your resume" : me.resume.file_name}</span>
                <label htmlFor="resume" className="cursor-pointer rounded-full px-3 py-1.5 text-bodhi-muted hover:bg-bodhi-sunk hover:text-bodhi-ink">Replace</label>
                <button type="button" className="rounded-full px-3 py-1.5 text-bodhi-muted hover:bg-bodhi-sunk hover:text-bodhi-ink" onClick={() => deleteResume().then(setMe, (e) => setError(e.message))}>Remove</button>
              </div>
            ) : (
              <label htmlFor="resume" className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-dashed border-bodhi-muted/50 px-4 text-bodhi-muted transition-colors hover:border-bodhi-clay-strong hover:text-bodhi-ink">
                <FileText className="size-5" aria-hidden />{uploading ? "Reading your resume, about 10 seconds" : "Choose a PDF or DOCX"}
              </label>
            )}
          </div>

          <details className="group">
            <summary className="w-fit rounded font-medium text-bodhi-clay-strong">Add the job description</summary>
            <textarea aria-label="Job description" className={`${inputClass} mt-3 min-h-32 py-3`} maxLength={20000} placeholder="Paste it here and the questions will follow it." value={jd} onChange={(e) => setJd(e.target.value)} />
          </details>
        </div>

        <div className="space-y-7">
          <Choice label="Language" value={language} options={LANGUAGES} onChange={setLanguage} />
          <fieldset>
            <legend className="mb-1.5 font-medium">Interviewer</legend>
            <div className="divide-y divide-bodhi-line overflow-hidden rounded-2xl border border-bodhi-line bg-bodhi-surface">
              {PERSONAS.map((p) => (
                <div key={p.id} className={`flex items-center gap-2 pr-3 transition-colors ${persona === p.id ? "bg-bodhi-clay-soft" : "hover:bg-bodhi-sunk/50"}`}>
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3.5 py-3 pl-4 has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-bodhi-clay-strong">
                    <input type="radio" name="persona" className="sr-only" checked={persona === p.id} onChange={() => setPersona(p.id)} />
                    <PersonOrb hue={p.hue} speaking={playing === p.id} className="size-11" />
                    <span className="min-w-0">
                      <span className="block font-medium">{p.name} <span className="font-normal text-bodhi-muted max-sm:block">{p.title}</span></span>
                      <span className="block text-bodhi-muted">{p.style}</span>
                    </span>
                  </label>
                  <button type="button" onClick={() => toggle(p.id, language)} aria-label={playing === p.id ? "Stop" : `Hear ${p.name}`} className="grid size-11 shrink-0 place-items-center rounded-full text-bodhi-clay-strong hover:bg-bodhi-surface">
                    {playing === p.id ? <Square className="size-4 fill-current" /> : <Volume2 className="size-5" />}
                  </button>
                </div>
              ))}
            </div>
          </fieldset>
          <Choice label="Length" value={quick} options={[{ value: "quick", label: "Quick, about 6 minutes" }, { value: "full", label: "Full, about 45 minutes" }]} onChange={setQuick} />
          {error && <Problem>{error}</Problem>}
          <Button type="submit" busy={busy || uploading} className="min-h-13 w-full text-lg">{busy ? "Preparing your questions" : "Continue"}</Button>
        </div>
      </form>
    </Page>
  );
}
