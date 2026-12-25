"use client";

import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { useSyncExternalStore } from "react";
import { CATCH } from "./motion";

interface Note { id: number; text: string; action?: { label: string; run: () => void } }
const NONE: Note[] = [];
let notes = NONE, next = 1;
const listeners = new Set<() => void>();
const set = (to: Note[]) => { notes = to; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const dismiss = (id: number) => set(notes.filter((n) => n.id !== id));

/** It stays for as long as the pointer or the focus is on it: an Undo must not leave from under a hand. */
const expire = (id: number) => setTimeout(() => (document.querySelector(".c-toasts:is(:hover, :focus-within)") ? expire(id) : dismiss(id)), 5000);

/** Show a short message at the bottom of the screen. Give an action for anything that can be undone. */
export function toast(text: string, action?: Note["action"]) {
  const id = next++;
  set([...notes.slice(-2), { id, text, action }]);
  expire(id);
}

/** Render once per screen (AppShell already does). A new one comes up from the edge and the others make room for it. */
export function Toaster() {
  const list = useSyncExternalStore(subscribe, () => notes, () => NONE);
  return (
    <MotionConfig reducedMotion="user" transition={{ ...CATCH, visualDuration: 0.26 }}>
      <div className="c-toasts" role="status" aria-live="polite">
        <AnimatePresence mode="popLayout">
          {list.map((n) => (
            <motion.div key={n.id} layout="position" className="c-toast" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.14 } }}>
              <span>{n.text}</span>
              {n.action && <button type="button" onClick={() => { n.action?.run(); dismiss(n.id); }}>{n.action.label}</button>}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
