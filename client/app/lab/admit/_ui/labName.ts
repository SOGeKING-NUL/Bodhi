"use client";

import { useSyncExternalStore } from "react";

const KEY = "lab-name", CHANGED = "lab-name-changed";

/** The landing's admit card keeps the visitor's name here; the lab home greets by it. */
export function setLabName(name: string) {
  sessionStorage.setItem(KEY, name.trim());
  dispatchEvent(new Event(CHANGED));
}

const subscribe = (notify: () => void) => {
  addEventListener(CHANGED, notify);
  return () => removeEventListener(CHANGED, notify);
};

/** The name typed on the admit card, or "" if none was (and always "" on the server). */
export const useLabName = () => useSyncExternalStore(subscribe, () => sessionStorage.getItem(KEY) ?? "", () => "");
