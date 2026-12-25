"use client";

import { useEffect, useState } from "react";
import type { Experience, Language } from "@/lib/api";
import { COMPANIES, EXPERIENCE, LANGUAGES } from "@/lib/data";
import { Checkbox, Combobox, FileDrop, Segmented, Shelf, TextArea, TextField, Toggle, type InterviewerId } from "../_ui";
import { Block, Chapter, Grid, Spec } from "./parts";

const NONE = () => {};
const RESUME = "Nikhil_Rao_Resume.pdf";

function LiveResume() {
  const [file, setFile] = useState<{ name: string; reading: boolean } | null>(null);
  useEffect(() => {
    if (!file?.reading) return;
    const t = setTimeout(() => setFile((f) => f && { ...f, reading: false }), 2500);
    return () => clearTimeout(t);
  }, [file]);
  return <FileDrop label="Resume" note="optional" fileName={file?.name} reading={file?.reading} onFile={(f) => setFile({ name: f.name, reading: true })} onRemove={() => setFile(null)} />;
}

export function Fill() {
  const [who, setWho] = useState<InterviewerId>("priya");
  const [language, setLanguage] = useState<Language>("en");
  const [experience, setExperience] = useState<Experience>("fresher");
  const [agree, setAgree] = useState(true);
  const [camera, setCamera] = useState(false);
  return (
    <Chapter id="fill" title="Fill in" note="The label sits above and the help below. An error says what to do next, in the place where you can do it.">
      <Block title="A line of text">
        <Grid n={3}>
          <Spec name="At rest"><TextField label="Your name" placeholder="As you want to be called" /></Spec>
          <Spec name="Hover" show="hover"><TextField label="Your name" placeholder="As you want to be called" /></Spec>
          <Spec name="Focus" show="focus"><TextField label="Your name" defaultValue="Nikhil" /></Spec>
          <Spec name="Filled, with a hint"><TextField label="Your name" defaultValue="Nikhil Rao" hint="The interviewer will use it." /></Spec>
          <Spec name="Error"><TextField label="Your name" error="Tell us your name to continue." /></Spec>
          <Spec name="Disabled"><TextField label="Your name" defaultValue="Nikhil Rao" disabled /></Spec>
        </Grid>
      </Block>
      <Block title="Longer, or from a list" note="The company field suggests names and still takes any other.">
        <Grid n={2}>
          <Spec name="Combobox"><Combobox label="Company" options={COMPANIES} defaultValue="Infosys" /></Spec>
          <Spec name="Text area"><TextArea label="Job description" note="optional" placeholder="Paste the job description here" rows={3} /></Spec>
        </Grid>
      </Block>
      <Block title="Resume" note="One box all the way through: the place to drop a file becomes the file that was dropped.">
        <Grid n={2}>
          <Spec name="Empty: this one works"><LiveResume /></Spec>
          <Spec name="A file held over it" show="hover"><FileDrop label="Resume" note="optional" onFile={NONE} onRemove={NONE} /></Spec>
          <Spec name="Being read"><FileDrop label="Resume" note="optional" fileName={RESUME} reading onFile={NONE} onRemove={NONE} /></Spec>
          <Spec name="Attached"><FileDrop label="Resume" note="optional" fileName={RESUME} onFile={NONE} onRemove={NONE} /></Spec>
          <Spec name="Refused"><FileDrop label="Resume" note="optional" error="That file is not a PDF or DOCX. Choose another one." onFile={NONE} onRemove={NONE} /></Spec>
        </Grid>
      </Block>
      <Block title="One of a few">
        <div className="pk-line">
          <Spec name="As wide as its words"><Segmented label="Language" options={LANGUAGES} value={language} onChange={setLanguage} /></Spec>
          <Spec name="Focus" show="focus"><Segmented label="Length" options={[{ value: "quick", label: "Quick" }, { value: "full", label: "Full" }]} value="quick" onChange={NONE} /></Spec>
        </div>
        <Spec name="As wide as the form" className="mt-8"><Segmented label="Experience" options={EXPERIENCE} value={experience} onChange={setExperience} full /></Spec>
      </Block>
      <Block title="Yes or no" note="A box for agreeing to something, a switch for turning something on.">
        <Grid n={5} sm={2}>
          <Spec name="Live"><Checkbox label="Resume" checked={agree} onChange={(e) => setAgree(e.target.checked)} /></Spec>
          <Spec name="Off"><Checkbox label="Resume" checked={false} readOnly /></Spec>
          <Spec name="Hover" show="hover"><Checkbox label="Resume" checked={false} readOnly /></Spec>
          <Spec name="Focus" show="focus"><Checkbox label="Resume" checked readOnly /></Spec>
          <Spec name="Disabled"><Checkbox label="Resume" checked readOnly disabled /></Spec>
          <Spec name="Live"><Toggle label="Camera" labelAfter checked={camera} onChange={setCamera} /></Spec>
          <Spec name="On"><Toggle label="Camera" labelAfter checked onChange={NONE} /></Spec>
          <Spec name="Press" show="press"><Toggle label="Camera" labelAfter checked onChange={NONE} /></Spec>
          <Spec name="Focus" show="focus"><Toggle label="Camera" labelAfter checked={false} onChange={NONE} /></Spec>
          <Spec name="Disabled"><Toggle label="Camera" labelAfter checked={false} onChange={NONE} disabled /></Spec>
        </Grid>
      </Block>
      <Block title="Your interviewer" note="Choose one and they step into the light. Play their voice first if you like: it follows the language chosen above. Arrow keys work.">
        <div className="c-panel pk-well"><Shelf value={who} onChange={setWho} language={language} /></div>
      </Block>
    </Chapter>
  );
}
