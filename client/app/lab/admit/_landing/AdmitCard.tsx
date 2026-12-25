"use client";

import { Play, Square } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import { useSample } from "@/components/VoiceSample";
import type { Language } from "@/lib/api";
import { LANGUAGES, PERSONAS } from "@/lib/data";
import { Bubbles, CombField, Cross, Highlight, Label, Magnetic, Seal, SectionBar, Sheet, Signature, Squiggle, Stamp, setLabName, useLabName } from "../_ui";
import { asWritten } from "./asWritten";
import { HOME, Stub } from "./Stub";

type Paper = "interview" | "gd";
const PAPERS: { value: Paper; label: string }[] = [{ value: "interview", label: "Interview, one to one" }, { value: "gd", label: "Group discussion" }];
const PEERS = ["Kabir", "Meera", "Aarav"];

/** Sheet 1, the hero: an admit card that works. Starting from it brings the ADMITTED stamp down and tears the stub off. */
export function AdmitCard() {
  const router = useRouter();
  const ids = useId();
  const kept = useLabName();
  const [typed, setTyped] = useState<string | null>(null);
  const [paper, setPaper] = useState<Paper>("interview");
  const [medium, setMedium] = useState<Language>("en");
  const [stampTilt, setStampTilt] = useState<number | null>(null);
  const [torn, setTorn] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const { playing, toggle } = useSample();

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const name = typed ?? kept;
  const signed = asWritten(name);
  const oneToOne = paper === "interview";
  const mediumLabel = LANGUAGES.find((l) => l.value === medium)?.label;

  const start = (e: MouseEvent<HTMLElement>) => {
    e.preventDefault();
    if (stampTilt != null) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setStampTilt(-12 + Math.random() * 7);
    timers.current = [setTimeout(() => setTorn(true), calm ? 0 : 230), setTimeout(() => router.push(HOME), calm ? 450 : 780)];
  };

  return (
    <div>
      <Sheet perforated="bottom" className="lp-card" aria-labelledby={`${ids}title`}>
        <Stamp tilt={-8} className="lp-practice">Practice</Stamp>

        <header className="lp-head">
          <Seal name="Bodhi" title="Practice" initials="B" size={96} />
          <h1 id={`${ids}title`} className="sheet-title">Admit card</h1>
          <div className="lp-head__code">
            <span className="barcode" aria-hidden>PRACTICE</span>
            <span className="label">Practice copy · Not an examination</span>
          </div>
          <div className="lp-head__line">
            <p className="sheet-title-hi" lang="hi">प्रवेश पत्र</p>
            <p className="lp-head__what">Practise job interviews and group discussions out loud, with an AI panel.</p>
          </div>
        </header>

        <SectionBar as="div">Spoken interview and group discussion · <span lang="hi">मौखिक साक्षात्कार</span></SectionBar>

        <div className="lp-body">
          <div className="lp-fields">
            <CombField className="lp-name" label="Name of candidate" hi="नाम" boxes={19} value={name} autoCapitalize="characters" enterKeyHint="done"
              onChange={(e) => { setTyped(e.target.value); setLabName(asWritten(e.target.value)); }}
              hint={<>{signed ? "Type your name." : <Highlight>Type your name.</Highlight>} It is only used to greet you.</>} />
            <div className="lp-row">
              <Label id={`${ids}paper`} hi="प्रश्नपत्र">Paper</Label>
              <div className="lp-val"><Bubbles labelledBy={`${ids}paper`} value={paper} onChange={setPaper} options={PAPERS} /></div>
            </div>
            <div className="lp-row">
              <Label id={`${ids}medium`} hi="माध्यम">Medium</Label>
              <div className="lp-val"><Bubbles labelledBy={`${ids}medium`} value={medium} onChange={setMedium} options={LANGUAGES} /></div>
            </div>
            <div className="lp-row">
              <Label hi="अवधि">Duration</Label>
              <div className="lp-val"><p key={paper} className="typed lp-retype">{oneToOne ? "About 6 minutes (quick) or 45 (full)" : "5, 8 or 12 minutes"}</p></div>
            </div>
            <div className="lp-row">
              <Label hi="स्थान">Venue</Label>
              <div className="lp-val"><p className="typed">This browser. Bring earphones.</p></div>
            </div>
            <div className="lp-row">
              <Label hi="समय">Reporting time</Label>
              <div className="lp-val"><p className="typed">Whenever you are ready.</p></div>
            </div>
          </div>

          <div className="lp-panel">
            {oneToOne ? <Label hi="पैनल">The panel (AI)</Label> : <Label hi="कक्ष">The room (AI)</Label>}
            <div className="lp-swap">
              <div className="lp-voices" inert={!oneToOne}>
                {PERSONAS.map((p) => {
                  const on = playing === p.id;
                  return (
                    <button key={p.id} type="button" className="lp-voice" aria-pressed={on} onClick={() => toggle(p.id, medium)}
                      aria-label={`${p.name}, ${p.title}. ${on ? "Stop" : "Play"} the voice sample in ${mediumLabel}`}>
                      <span className="lp-voice__seal">
                        <Seal name={p.name} title={p.title} size={96} />
                        <span className="lp-voice__key">{on ? <Square size={10} fill="currentColor" aria-hidden /> : <Play size={11} fill="currentColor" aria-hidden />}</span>
                      </span>
                      <span className="lp-voice__name">{p.name}</span>
                      <span className="lp-voice__sub"><span className="small muted">{p.title}</span><Squiggle active={on} ink="stamp" /></span>
                    </button>
                  );
                })}
              </div>
              <div className="lp-room" inert={oneToOne}>
                <span className="lp-seat lp-seat--head"><Seal name="Moderator" size={64} />Moderator</span>
                {PEERS.map((peer) => <span key={peer} className="lp-seat"><Seal name={peer} plain size={64} />{peer}</span>)}
                <span className="lp-seat"><Seal name="YOU" empty size={64} />Your seat</span>
              </div>
            </div>
            <p className="small lp-panel__note">{oneToOne ? `Press a seal to hear the voice in ${mediumLabel}.` : "Three other candidates and a moderator, all AI."}</p>
          </div>
        </div>

        <div className="lp-signs">
          <div className="lp-sign">
            <div className="lp-sign__line">
              {signed ? <Signature key={signed} name={signed} /> : <span className="small muted lp-sign__here"><Cross ink="pen" size={16} />sign by typing your name above</span>}
            </div>
            <Label hi="परीक्षार्थी के हस्ताक्षर">Signature of candidate</Label>
          </div>
          <div className="lp-sign">
            <div className="lp-sign__line">
              <Signature scrawl ink="print" name="the controller of practice" />
              <Seal name="Bodhi" plain size={40} initials="B" />
            </div>
            <Label>Controller of practice</Label>
            <p className="small muted">Issued by an AI. The panel and its voices are AI.</p>
          </div>
        </div>

        {stampTilt != null && <Stamp land size="lg" tilt={stampTilt} className="lp-admitted">Admitted</Stamp>}
        <p className="sr" role="status">{stampTilt != null ? "Admitted. Taking you to your file." : ""}</p>
      </Sheet>

      <div className="lp-tear" data-torn={torn || undefined}>
        <Magnetic className="block" reach={56} max={5} turn={0.7}><Stub onStart={start} /></Magnetic>
      </div>
    </div>
  );
}
