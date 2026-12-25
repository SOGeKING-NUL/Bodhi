"use client";

import { useState } from "react";
import type { Experience } from "@/lib/api";
import { EXPERIENCE, PERSONAS } from "@/lib/data";
import { Bubble, Bubbles, Label, Seal, Segmented, StrikeToggle, Switch } from "../_ui";
import { KitSheet, Row, Spec, Specs } from "./parts";

const nothing = () => {};
const LENGTHS = [{ value: "5", label: "5 min" }, { value: "8", label: "8 min" }, { value: "12", label: "12 min" }] as const;

export function Choose() {
  const [experience, setExperience] = useState<Experience | null>("fresher");
  const [persona, setPersona] = useState("rajesh");
  const [camera, setCamera] = useState(false);
  const [muted, setMuted] = useState(false);
  const [length, setLength] = useState<string>("8");
  return (
    <KitSheet id="choose" intro="Whatever you choose is filled in with green: the circle is darkened, the word is underlined, the block is inked.">
      <Row title="Circles" note="Darken one circle. Arrow keys move between them.">
        <div className="w-full"><Label hi="अनुभव" id="kit-exp">Experience</Label><Bubbles labelledBy="kit-exp" value={experience} onChange={setExperience} options={EXPERIENCE} caption="Darken one circle." /></div>
        <Specs>
          <Spec state="Rest"><Bubble letter="A" name="s1" value="a" checked={false} onChange={nothing}>Fresher</Bubble></Spec>
          <Spec state="Hover" force="hover"><Bubble letter="A" name="s2" value="a" checked={false} onChange={nothing}>Fresher</Bubble></Spec>
          <Spec state="Focus" force="focus"><Bubble letter="A" name="s3" value="a" checked={false} onChange={nothing}>Fresher</Bubble></Spec>
          <Spec state="Chosen"><Bubble letter="A" name="s4" value="a" checked onChange={nothing}>Fresher</Bubble></Spec>
          <Spec state="Disabled"><Bubble letter="A" name="s5" value="a" checked={false} disabled onChange={nothing}>Fresher</Bubble></Spec>
        </Specs>
      </Row>
      <Row title="Circle on a ruled row" note="For a choice that needs more than a word.">
        <div role="radiogroup" aria-label="Panel member" className="grid w-full gap-x-10 md:grid-cols-2">
          {PERSONAS.map((p, i) => (
            <Bubble key={p.id} letter={"ABCD"[i]} name="kit-panel" value={p.id} checked={persona === p.id} onChange={setPersona} row>
              <span className="flex items-center gap-3"><Seal name={p.name} size={40} /><span>{p.name}<span className="bubble__note">{p.title}</span></span></span>
            </Bubble>
          ))}
        </div>
      </Row>
      <Row title="Strike-out" note="Yes or no, as a form asks it.">
        <div className="w-full"><StrikeToggle label="Camera" checked={camera} onChange={setCamera} /></div>
        <Specs>
          <Spec state="Yes"><StrikeToggle label="Camera" note="" checked onChange={nothing} /></Spec>
          <Spec state="Hover" force="hover"><StrikeToggle label="Camera" note="" checked onChange={nothing} /></Spec>
          <Spec state="Focus" force="focus"><StrikeToggle label="Camera" note="" checked onChange={nothing} /></Spec>
          <Spec state="Press" force="press"><StrikeToggle label="Camera" note="" checked onChange={nothing} /></Spec>
          <Spec state="Disabled"><StrikeToggle label="Camera" note="" checked={false} disabled onChange={nothing} /></Spec>
        </Specs>
      </Row>
      <Row title="Switch" note="The compact one, for the live room.">
        <div className="w-full"><Switch checked={muted} onChange={setMuted}>{muted ? "You are muted" : "Mute"}</Switch></div>
        <Specs>
          <Spec state="On"><Switch checked onChange={nothing}>Mute</Switch></Spec>
          <Spec state="Hover" force="hover"><Switch checked={false} onChange={nothing}>Mute</Switch></Spec>
          <Spec state="Focus" force="focus"><Switch checked={false} onChange={nothing}>Mute</Switch></Spec>
          <Spec state="Press" force="press"><Switch checked={false} onChange={nothing}>Mute</Switch></Spec>
          <Spec state="Disabled"><Switch checked={false} disabled onChange={nothing}>Mute</Switch></Spec>
        </Specs>
      </Row>
      <Row title="Tabs and segments" note="The same row picks a value or switches what is shown below it.">
        <div className="w-full"><Segmented as="choice" label="Length in minutes" value={length} onChange={setLength} options={LENGTHS} /></div>
        <Specs min={230}>
          <Spec state="Hover on another" force="hover"><Segmented as="choice" label="Length" value="5" onChange={nothing} options={LENGTHS} /></Spec>
          <Spec state="Focus" force="focus"><Segmented as="choice" label="Length" value="5" onChange={nothing} options={LENGTHS} /></Spec>
        </Specs>
      </Row>
    </KitSheet>
  );
}
