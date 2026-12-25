"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

/** The state a lab screen should show, from `?state=` in the address. The first one listed is the default. */
export function useLabState<T extends string>(states: readonly T[]): T {
  const asked = useSearchParams().get("state");
  return states.find((s) => s === asked) ?? states[0];
}

/** Lab scaffolding, not design: a plain switcher fixed at the bottom left, so every state of a screen can be seen. */
export function LabStates({ states }: { states: readonly string[] }) {
  const router = useRouter();
  const path = usePathname();
  const now = useLabState(states);
  return (
    <label className="labstates">
      Lab state
      <select value={now} onChange={(e) => router.replace(e.target.value === states[0] ? path : `${path}?state=${e.target.value}`, { scroll: false })}>
        {states.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
    </label>
  );
}
