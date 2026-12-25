"use client";

import type { ReactNode } from "react";
import { Label, PhotoBox, SectionBar } from "../_ui";
import type { Media } from "./useMedia";
import "./room.css";

/** The desk during a live session: the strip carries the room's controls, and nothing on it leads away by accident. */
export function Frame({ controls, children }: { controls: ReactNode; children: ReactNode }) {
  return (
    <div className="desk room-desk">
      <header className="strip">
        <p className="strip__brand">Bodhi&nbsp;·&nbsp;<span lang="hi">बोधि</span></p>
        <div className="strip__right">{controls}</div>
      </header>
      <main className="desk__main pt-1">{children}</main>
    </div>
  );
}

export interface Cell { label: string; hi?: string; value: ReactNode; /** left out on a phone, where the room has to fit */ extra?: boolean; wide?: boolean }

/** The head of an answer sheet: its title, the particulars, and the photograph box with your camera in it. */
export function Head({ hi, title, aside, cells, media }: { hi: string; title: string; aside: string; cells: Cell[]; media: Media }) {
  return (
    <header>
      <SectionBar as="h1" aside={<span className="max-sm:hidden">{aside}</span>}><span lang="hi">{hi}</span> / {title}</SectionBar>
      <div className="mt-4 flex items-stretch gap-4">
        <dl className="room-cells">
          {cells.map((c) => (
            <div key={c.label} data-wide={c.wide || undefined} className={c.extra ? "max-sm:hidden" : undefined}>
              <dt><Label hi={c.hi}>{c.label}</Label></dt>
              <dd className="typed">{c.value}</dd>
            </div>
          ))}
        </dl>
        <PhotoBox size="sm" stream={media.video} empty={media.cam === "on" ? "Your camera" : "Camera off"} className={media.cam === "on" ? undefined : "max-sm:hidden"} />
      </div>
    </header>
  );
}
