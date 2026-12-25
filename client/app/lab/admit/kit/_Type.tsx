import type { ReactNode } from "react";
import { Highlight, Label, Marks, Remark, SectionBar, Stamp } from "../_ui";
import { KitSheet } from "./parts";

function Hand({ who, how, children }: { who: string; how: string; children: ReactNode }) {
  return <div className="kit-hand"><div className="kit-hand__who"><p className="kit-row__name">{who}</p><p className="small muted">{how}</p></div><div className="min-w-0">{children}</div></div>;
}

function Proof({ name, spec, children }: { name: string; spec: string; children: ReactNode }) {
  return <div className="kit-proof"><div><h3 className="kit-row__name">{name}</h3><p className="kit-proof__spec">{spec}</p></div><div className="min-w-0">{children}</div></div>;
}

/** The same words in the three languages a session can be held in. */
function Tongues({ en, hinglish, hi, className }: { en: string; hinglish: string; hi: string; className: string }) {
  return (
    <dl className="kit-tongues">
      <dt className="label">English</dt><dd className={className}>{en}</dd>
      <dt className="label">Hinglish</dt><dd className={className}>{hinglish}</dd>
      <dt className="label" lang="hi">हिन्दी</dt><dd className={className} lang="hi">{hi}</dd>
    </dl>
  );
}

export function Type() {
  return (
    <KitSheet id="type" intro="Everything is one ink, so you know who wrote a line by its letters, its weight and where it sits.">
      <div className="kit-hands">
        <Hand who="The form prints" how="Archivo, narrow and heavy, dead level"><p className="heading">You chose Postgres for the orders API. Why that database, and not MongoDB?</p></Hand>
        <Hand who="The candidate types" how="Courier Prime in the text colour, on a rule"><p className="typed ruled">Two customers could order the last item at the same moment, so the check and the order had to go through <span className="struck">basically</span> together.</p></Hand>
        <Hand who="The examiner writes" how="Kalam in green, a degree or two off level"><p><Remark arrow>lead with this next time</Remark></p></Hand>
        <Hand who="The office stamps" how="Archivo in a double frame, uneven, turned further"><div className="flex items-center gap-10 py-2"><Stamp size="lg" tilt={-6}>Good</Stamp><Marks value={78} /></div></Hand>
      </div>

      <Proof name="Sheet title" spec="Archivo 800, width 62, 44 to 96px"><p className="sheet-title">Admit card</p><p className="sheet-title-hi" lang="hi">प्रवेश पत्र</p></Proof>
      <Proof name="Section bar" spec="Archivo 750, width 70, 18px"><SectionBar as="div" aside="One to one"><span lang="hi">मौखिक साक्षात्कार</span> / Spoken interview</SectionBar></Proof>
      <Proof name="Heading" spec="Archivo 750, width 75, 24px"><p className="heading">What shall we practise, Nikhil?</p></Proof>
      <Proof name="Label" spec="Archivo 650, width 88, 11px. Hindi first"><Label no={3} hi="नाम">Name of candidate</Label></Proof>
      <Proof name="Body" spec="Archivo 420, width 100, 16 on 25"><p>In a group discussion you sit with three other candidates and a moderator. <Highlight>Hold the space bar to speak.</Highlight> Holding it while someone else is talking cuts them off, so choose your moment.</p></Proof>
      <Proof name="Small" spec="Archivo 420, 14 on 20"><p className="small muted">Camera checks run in your browser. Your video is never uploaded.</p></Proof>
      <Proof name="Typed caption" spec="Courier Prime 400, 20 to 28px"><Tongues className="caption" en="Why that database, and not the other one?" hinglish="Wahi database kyun, doosra kyun nahi?" hi="वही डेटाबेस क्यों, दूसरा क्यों नहीं?" /></Proof>
      <Proof name="Handwriting" spec="Kalam 400, 20px, turned 2 degrees"><Tongues className="hand hand--marker" en="start with the result, then the story" hinglish="pehle result, phir kahani" hi="पहले नतीजा, फिर कहानी" /></Proof>
    </KitSheet>
  );
}
