"use client";

import { Shuffle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button, Choice, Field, inputClass, Page, Problem } from "@/components/ui";
import { createDiscussion, getMe, updateMe, type Language } from "@/lib/api";
import { LANGUAGES, TOPICS } from "@/lib/data";

export default function DiscussionSetup() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [topic, setTopic] = useState("");
  const [minutes, setMinutes] = useState(8);
  const [language, setLanguage] = useState<Language>("en");
  const [shown, setShown] = useState(TOPICS.slice(0, 5));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const shuffle = () => setShown([...TOPICS].sort(() => Math.random() - 0.5).slice(0, 5));
  useEffect(() => {
    shuffle();
    getMe().then((m) => setName((n) => n || m.full_name), () => {});
  }, []);

  const start = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { id } = await createDiscussion({ name, topic, minutes, language });
      updateMe({ full_name: name }).catch(() => {});
      router.push(`/session/${id}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <Page>
      <h1 className="mt-6 font-serif text-5xl tracking-[-0.02em]">Set up a group discussion</h1>
      <p className="mt-4 max-w-[60ch] text-lg text-bodhi-muted">
        You sit with three other candidates, as in a placement round. Hold the space bar to speak, or the button on a phone, and let go when you are done. Holding it while someone else is talking cuts them off, so choose your moment.
      </p>
      <form onSubmit={start} className="mt-9 space-y-8">
        <div>
          <Field label="Topic">{(id) => <input id={id} className={`${inputClass} text-lg`} required minLength={4} maxLength={200} placeholder="Type your own, or pick one below" value={topic} onChange={(e) => setTopic(e.target.value)} />}</Field>
          <ul className="mt-3">
            {shown.map((t) => (
              <li key={t}><button type="button" onClick={() => setTopic(t)} className={`-mx-3 min-h-11 w-[calc(100%+1.5rem)] rounded-xl px-3 pt-1 text-left transition-colors hover:bg-bodhi-sunk ${topic === t ? "font-medium text-bodhi-clay-strong" : ""}`}>{t}</button></li>
            ))}
          </ul>
          <Button kind="plain" className="-ml-5 mt-1" onClick={shuffle}><Shuffle className="size-4" aria-hidden />Show other topics</Button>
        </div>
        <Field label="Your name">{(id) => <input id={id} className={inputClass} required maxLength={60} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />}</Field>
        <div className="flex flex-wrap gap-x-12 gap-y-8">
          <Choice label="Length" value={minutes} options={[5, 8, 12].map((m) => ({ value: m, label: `${m} minutes` }))} onChange={setMinutes} />
          <Choice label="Language" value={language} options={LANGUAGES} onChange={setLanguage} />
        </div>
        {error && <Problem>{error}</Problem>}
        <Button type="submit" busy={busy} className="min-h-13 px-8 text-lg">{busy ? "Getting the room ready" : "Continue"}</Button>
      </form>
    </Page>
  );
}
