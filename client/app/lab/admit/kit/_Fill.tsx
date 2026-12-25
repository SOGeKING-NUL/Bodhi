"use client";

import { useState } from "react";
import { COMPANIES, ROLES } from "@/lib/data";
import { Attach, CombField, Combobox, Field, Textarea } from "../_ui";
import { KitSheet, Row, Spec, Specs } from "./parts";

const nothing = () => {};

export function Fill() {
  const [name, setName] = useState("Nikhil Rao");
  const [company, setCompany] = useState("Infosys");
  const [role, setRole] = useState("");
  const [file, setFile] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const pick = (f: File) => { setReading(true); setTimeout(() => { setReading(false); setFile(f.name); }, 3000); };
  return (
    <KitSheet id="fill" intro="Printed labels, ruled lines, and your own words typed on them. This first set is live.">
      <div className="kit-form">
        <Combobox no={1} hi="कंपनी" label="Company" options={COMPANIES} value={company} onChange={(e) => setCompany(e.target.value)} />
        <Combobox no={2} hi="पद" label="Role" options={ROLES} placeholder="Backend Engineer" value={role} onChange={(e) => setRole(e.target.value)} />
        <CombField no={3} hi="नाम" label="Name of candidate" value={name} onChange={(e) => setName(e.target.value)} hint="Type your name. It is only used to greet you." />
        <Attach fileName={file} reading={reading} onRemove={() => setFile(null)} onPick={pick} />
      </div>
      <Row title="Ruled line" note="With suggestions it is the same line and the browser's own list.">
        <Specs min={190}>
          <Spec state="Empty" wide><Field label="Company" placeholder="Infosys" /></Spec>
          <Spec state="Hover" force="hover" wide><Field label="Company" placeholder="Infosys" /></Spec>
          <Spec state="Focus" force="focus" wide><Field label="Company" defaultValue="Info" /></Spec>
          <Spec state="Filled" wide><Field label="Company" defaultValue="Infosys" /></Spec>
          <Spec state="Error" wide><Field label="Company" error="which company? fill this in" /></Spec>
          <Spec state="Disabled" wide><Field label="Company" defaultValue="Infosys" disabled /></Spec>
        </Specs>
      </Row>
      <Row title="Comb" note="One box to a letter, for a name. On a phone it is a ruled line.">
        <Specs min={290}>
          <Spec state="Focus" force="focus" wide><CombField boxes={10} label="Name" defaultValue="Nikhil" /></Spec>
          <Spec state="Error" wide><CombField boxes={10} label="Name" error="your name goes here" /></Spec>
        </Specs>
      </Row>
      <Row title="Ruled area" note="For a pasted job description or your own topic.">
        <Specs min={290}>
          <Spec state="Empty" wide><Textarea rows={3} label="Job description, optional" placeholder="Paste it here." onChange={nothing} /></Spec>
          <Spec state="Error" wide><Textarea rows={3} label="Your topic" defaultValue="Jobs" error="a few more words, so there is something to argue about" /></Spec>
        </Specs>
      </Row>
      <Row title="Resume clip" note="Optional everywhere it appears.">
        <Specs min={290}>
          <Spec state="Hover, or a file held over it" force="hover" wide><Attach onPick={nothing} onRemove={nothing} /></Spec>
          <Spec state="Focus" force="focus" wide><Attach onPick={nothing} onRemove={nothing} /></Spec>
          <Spec state="Reading" wide><Attach reading onPick={nothing} onRemove={nothing} /></Spec>
          <Spec state="Attached" wide><Attach fileName="Nikhil_Rao.pdf" onPick={nothing} onRemove={nothing} /></Spec>
        </Specs>
      </Row>
    </KitSheet>
  );
}
