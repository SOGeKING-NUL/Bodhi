"use client";

import { useSyncExternalStore } from "react";

const EVENT = "cabin-lab-state";
const subscribe = (l: () => void) => { addEventListener("popstate", l); addEventListener(EVENT, l); return () => { removeEventListener("popstate", l); removeEventListener(EVENT, l); }; };
const read = () => new URLSearchParams(location.search).get("state") ?? "";

/** The state a screen should show, from `?state=` in the address. The first one is the default. */
export function useLabState<T extends string>(states: readonly T[]): T {
  const raw = useSyncExternalStore(subscribe, read, () => "");
  return states.includes(raw as T) ? (raw as T) : states[0];
}

/** Lab scaffolding, not design: a switcher at the bottom left for the states of a screen. */
export function LabStates<T extends string>({ states }: { states: readonly T[] }) {
  const now = useLabState(states);
  const go = (state: T) => {
    const url = new URL(location.href);
    url.searchParams.set("state", state);
    history.replaceState(null, "", url);
    dispatchEvent(new Event(EVENT));
  };
  return (
    <details className="c-lab">
      <summary>Lab state: {now}</summary>
      <div>{states.map((s) => <button key={s} type="button" aria-pressed={s === now} onClick={() => go(s)}>{s}</button>)}</div>
    </details>
  );
}
