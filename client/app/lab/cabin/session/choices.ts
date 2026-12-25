"use client";

import { useSyncExternalStore } from "react";
import type { DiscussionSetup, InterviewSetup } from "../_data";

/** What was chosen on the setup screens, carried to the check, the room and the report. `done` is when its report arrived. */
export interface Choices { interview?: InterviewSetup & { done?: string }; discussion?: DiscussionSetup & { done?: string } }

const KEY = "cabin-setup";
const NONE: Choices = {};
let raw: string | null = null;
let kept = NONE;

function read(): Choices {
  const now = sessionStorage.getItem(KEY);
  if (now !== raw) {
    raw = now;
    try { kept = now ? (JSON.parse(now) as Choices) : NONE; } catch { kept = NONE; }
  }
  return kept;
}

/** Nothing listens: each screen writes just before it hands over to the next one. */
const silent = () => () => {};
export const useChoices = () => useSyncExternalStore(silent, read, () => NONE);
export const keep = (part: Choices) => sessionStorage.setItem(KEY, JSON.stringify({ ...read(), ...part }));
