"use client";

import { Play, Square } from "lucide-react";
import { useState } from "react";
import { useSample } from "@/components/VoiceSample";
import type { Language } from "@/lib/api";
import { LANGUAGES, PERSONAS } from "@/lib/data";
import { Arrow, ArrowCurve, Button, Caret, Clip, Cross, Magnifier, Paperclip, Pin, Ring, Scissors, Seal, Segmented, Signature, Squiggle, Staple, Star, Tick } from "../_ui";
import { KitSheet, Row, Spec, Specs } from "./parts";

const PEERS = ["Aarav", "Kabir", "Dev", "Meera", "Ananya", "Sana"];

export function Panel() {
  const { playing, toggle } = useSample();
  const [language, setLanguage] = useState<Language>("en");
  const [signed, setSigned] = useState(0);
  return (
    <KitSheet id="panel" intro="A panel member is a rubber-stamp seal and a signature. They are AI, and so are the voices. Press a seal to hear one.">
      <div className="mt-4"><Segmented as="choice" label="Language of the voice" value={language} onChange={setLanguage} options={LANGUAGES} /></div>
      <ul className="kit-panel">
        {PERSONAS.map((p) => {
          const on = playing === p.id;
          return (
            <li key={p.id}>
              <button type="button" className="kit-voice" aria-pressed={on} aria-label={`${on ? "Stop" : "Play"} the voice of ${p.name}`} onClick={() => toggle(p.id, language)}>
                <Seal name={p.name} title={p.title} size={160} className="kit-voice__seal" />
                <span className="kit-voice__key" aria-hidden>{on ? <Square size={12} fill="currentColor" /> : <Play size={13} fill="currentColor" />}</span>
              </button>
              <div className="kit-voice__line">{on ? <Squiggle active /> : <Signature name={p.name} />}</div>
              <h3 className="heading">{p.name}</h3>
              <p className="small">{p.title}</p>
              <p className="small muted">{p.style}</p>
            </li>
          );
        })}
      </ul>
      <Row title="In a group discussion" note="Initials only. The dashed seat is yours.">
        <ul className="kit-room">
          <li><Seal name="Moderator" initials="M" size={64} />Moderator</li>
          {PEERS.map((p) => <li key={p}><Seal name={p} plain size={64} />{p}</li>)}
          <li><Seal name="You" empty size={64} />Your seat</li>
        </ul>
      </Row>
      <Row title="Four sizes" note="The lettering drops away before it gets too small to read.">
        {([160, 96, 64, 40] as const).map((s) => <Seal key={s} name="Bodhi" title="Practice" size={s} />)}
        <Seal name="Bodhi" title="Practice" size={96} tone="print" />
      </Row>
      <Row title="Signatures">
        <Specs min={150}>
          <Spec state="Candidate"><Signature name="Nikhil Rao" /></Spec>
          <Spec state="Half signed, while held"><Signature name="Nikhil Rao" progress={0.55} /></Spec>
          <Spec state="Examiner, on a mark"><Signature name="Rajesh K." ink="marker" size="sm" /></Spec>
          <Spec state="Controller of practice"><Signature scrawl ink="print" /></Spec>
        </Specs>
        <span className="flex min-h-11 items-center gap-6"><Button variant="secondary" size="sm" onClick={() => setSigned(signed + 1)}>Sign it</Button><Signature key={signed} name="Priya Sharma" draw={signed > 0} /></span>
      </Row>
      <Row title="Pen marks" note="One pen, 1.75px, round ends. Steel for the things that hold paper.">
        <Specs min={92}>
          <Spec state="Tick"><Tick size={30} /></Spec><Spec state="Cross"><Cross size={30} /></Spec><Spec state="Ring"><Ring size={30} /></Spec><Spec state="Star"><Star size={30} /></Spec>
          <Spec state="Arrow"><Arrow size={30} /></Spec><Spec state="Margin arrow"><ArrowCurve size={30} /></Spec><Spec state="Caret"><Caret size={30} /></Spec><Spec state="Magnifier"><Magnifier size={30} /></Spec>
          <Spec state="Scissors"><Scissors size={30} /></Spec><Spec state="Paperclip"><Paperclip size={30} /></Spec><Spec state="Clip"><Clip size={52} /></Spec><Spec state="Staple"><Staple size={11} /></Spec><Spec state="Pin"><Pin size={28} /></Spec>
        </Specs>
      </Row>
    </KitSheet>
  );
}
