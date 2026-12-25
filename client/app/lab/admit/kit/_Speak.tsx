"use client";

import { useState } from "react";
import type { Language } from "@/lib/api";
import { LANGUAGES } from "@/lib/data";
import { Clock, HoldStamp, PhotoBox, Segmented, SpeakerLine, Squiggle, TypedCaption } from "../_ui";
import { KitSheet, Row, Spec, Specs } from "./parts";

const nothing = () => {};
const SAID: Record<Language, string> = {
  en: "Why did the transaction matter? What breaks without it?",
  hinglish: "Transaction kyun zaroori tha? Uske bina kya toot jaata?",
  hi: "ट्रांज़ैक्शन क्यों ज़रूरी था? उसके बिना क्या टूट जाता?",
};

export function Speak() {
  const [language, setLanguage] = useState<Language>("en");
  const [holding, setHolding] = useState(false);
  return (
    <KitSheet id="speak" intro="In a live room one thing moves at a time, and it is marigold: the pen line of whoever is speaking.">
      <Row title="Speaker line">
        <Specs min={260}>
          <Spec state="The interviewer speaks"><SpeakerLine name="Rajesh Krishnan" title="Engineering manager" state="speaking" /></Spec>
          <Spec state="Your turn"><SpeakerLine name="Rajesh Krishnan" title="Engineering manager" state="listening" /></Spec>
          <Spec state="Between the two"><SpeakerLine name="Rajesh Krishnan" title="Engineering manager" state="thinking" /></Spec>
          <Spec state="A candidate, in a discussion"><SpeakerLine name="Kabir" plain sealSize={40} state="listening" /></Spec>
        </Specs>
      </Row>
      <Row title="Typed caption" note="Word by word, at the pace of speech. Room for the whole sentence is kept from the start.">
        <div className="w-full">
          <Segmented as="choice" label="Language of the caption" value={language} onChange={setLanguage} options={LANGUAGES} />
          <div className="mt-4 min-h-32" lang={language === "hi" ? "hi" : undefined}><TypedCaption text={SAID[language]} /></div>
        </div>
      </Row>
      <Row title="Hold to speak" note="Held, it goes down and turns marigold: you are live.">
        <div className="grid w-full gap-5">
          <HoldStamp holding={holding} onHold={setHolding} space={false} />
          <div className="kit-level ruled"><Squiggle active={holding} className="h-14" /></div>
          <p className="small muted" role="status">{holding ? "Listening to you" : "Press and hold it, or tab to it and hold space."}</p>
        </div>
        <Specs min={270}>
          <Spec state="Hover" force="hover" wide><HoldStamp holding={false} onHold={nothing} space={false} /></Spec>
          <Spec state="Focus" force="focus" wide><HoldStamp holding={false} onHold={nothing} space={false} /></Spec>
          <Spec state="Held" wide><HoldStamp holding onHold={nothing} space={false} /></Spec>
          <Spec state="Disabled" wide><HoldStamp holding={false} onHold={nothing} disabled space={false} /></Spec>
        </Specs>
      </Row>
      <Row title="Clock and camera" note="The picture stays on the device.">
        <Specs min={200}>
          <Spec state="Session clock"><Clock seconds={252} /></Spec>
          <Spec state="Camera, at the check"><PhotoBox caption="Stays on this device" /></Spec>
          <Spec state="Camera, in the room"><PhotoBox size="sm" /></Spec>
        </Specs>
      </Row>
    </KitSheet>
  );
}
