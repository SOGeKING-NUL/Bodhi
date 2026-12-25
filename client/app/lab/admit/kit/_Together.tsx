"use client";

import { useState } from "react";
import type { Language } from "@/lib/api";
import { COMPANIES, LANGUAGES, PERSONAS } from "@/lib/data";
import { Bubbles, Button, Combobox, HoldStamp, Label, Leaders, Progress, Remark, SectionBar, Sheet, SpeakerLine, Squiggle, Stamp, TypedCaption } from "../_ui";
import { KitSheet } from "./parts";

type Id = (typeof PERSONAS)[number]["id"];
const ASKS: Record<Id, Record<Language, string>> = {
  priya: { en: "Tell me about yourself.", hinglish: "Apne baare mein bataiye.", hi: "अपने बारे में बताइए।" },
  rajesh: { en: "Why that database, and not the other one?", hinglish: "Wahi database kyun, doosra kyun nahi?", hi: "वही डेटाबेस क्यों, दूसरा क्यों नहीं?" },
  arjun: { en: "What did you ship last month?", hinglish: "Pichhle mahine aapne kya ship kiya?", hi: "पिछले महीने आपने क्या शिप किया?" },
  meenakshi: { en: "Can you do it in one pass?", hinglish: "Kya ise ek hi pass mein kar sakte hain?", hi: "क्या इसे एक ही पास में कर सकते हैं?" },
};

/** The parts at work: hand in the form, hear the question, hold to answer, and the examiner writes in the margin. */
export function Together() {
  const [company, setCompany] = useState("Infosys");
  const [persona, setPersona] = useState<Id>("rajesh");
  const [language, setLanguage] = useState<Language>("en");
  const [step, setStep] = useState<"form" | "asked" | "ready" | "answering" | "marked">("form");
  const [go, setGo] = useState(0);
  const p = PERSONAS.find((x) => x.id === persona) ?? PERSONAS[0];
  const handedIn = step !== "form";
  const hold = (on: boolean) => { if (on) setStep("answering"); else if (step === "answering") setStep("marked"); };
  return (
    <KitSheet id="together" desk>
      <div className="kit-together">
        <Sheet size="narrow" as="article">
          <SectionBar as="h3" aside="In short"><span lang="hi">प्रपत्र क</span> / Form A</SectionBar>
          <fieldset disabled={handedIn} className="mt-6 grid gap-6">
            <legend className="sr">A practice interview</legend>
            <Combobox no={1} hi="कंपनी" label="Company" options={COMPANIES} value={company} onChange={(e) => setCompany(e.target.value)} />
            <div><Label no={2} hi="पैनल" id="kit-t-panel">Panel member (AI)</Label><Bubbles className="kit-two" labelledBy="kit-t-panel" value={persona} onChange={setPersona} options={PERSONAS.map((x) => ({ value: x.id, label: x.name }))} /></div>
            <div><Label no={3} hi="माध्यम" id="kit-t-medium">Medium</Label><Bubbles labelledBy="kit-t-medium" value={language} onChange={setLanguage} options={LANGUAGES} /></div>
          </fieldset>
          <div className="kit-together__end">
            {handedIn
              ? <><Stamp size="lg" land tilt={-6}>Admitted</Stamp><Button variant="quiet" size="sm" onClick={() => { setStep("form"); setGo(go + 1); }}>Fill it in again</Button></>
              : <Progress key={go} full busyLabel="Preparing your questions" duration={2000} onDone={() => setStep("asked")}>Continue</Progress>}
          </div>
        </Sheet>
        <Sheet size="narrow" as="article" className="flex flex-col">
          <SectionBar as="h3" aside="Oral"><span lang="hi">उत्तर पत्रक</span> / Answer sheet</SectionBar>
          <SpeakerLine className="mt-6" name={p.name} title={p.title} state={step === "asked" ? "speaking" : "listening"} />
          <div className="kit-together__asks" lang={language === "hi" ? "hi" : undefined}>
            {handedIn ? <TypedCaption key={go} text={ASKS[persona][language]} onDone={() => setStep((s) => (s === "asked" ? "ready" : s))} /> : <div className="grid gap-4 pt-2"><Leaders block loading /><Leaders block loading /><p className="small muted">The question is typed here once the form is in.</p></div>}
          </div>
          <Label hi="उत्तर">Your answer (spoken)</Label>
          <div className="kit-level ruled mt-2"><Squiggle active={step === "answering"} className="h-16" /></div>
          <div className="mt-6 grid gap-3"><HoldStamp className="w-full" holding={step === "answering"} onHold={hold} disabled={step === "form" || step === "asked"} space={false} />
            <div className="min-h-14">{step === "marked" ? <Remark arrow>say the result first</Remark> : <p className="small muted">{step === "answering" ? "Listening to you" : "A specimen: nothing is recorded."}</p>}</div>
          </div>
        </Sheet>
      </div>
    </KitSheet>
  );
}
