"use client";

import { useState } from "react";
import type { Language } from "@/lib/api";
import { LANGUAGES } from "@/lib/data";
import { Segmented, Shelf, type InterviewerId } from "../_ui";

/** Section 2: the four interviewers on the shelf, with their voices in three languages. */
export function Across() {
  const [who, setWho] = useState<InterviewerId>("priya");
  const [language, setLanguage] = useState<Language>("en");
  return (
    <section className="c-stage cl-across" aria-labelledby="cl-across">
      <h2 id="cl-across" className="c-title">Who sits across the desk.</h2>
      <p className="c-lead">Four interviewers, four ways of asking. Pick one and they say hello.</p>
      <Segmented label="Language of the voice samples" options={LANGUAGES} value={language} onChange={setLanguage} />
      {/* A new language is a new shelf, so a sample in the old one stops. */}
      <Shelf key={language} value={who} onChange={setWho} language={language} playOnChoose />
    </section>
  );
}
