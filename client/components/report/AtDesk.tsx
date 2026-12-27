"use client";

import type { ReactNode } from "react";
import { DeskScene, TableScene, type InterviewerId, type PegState } from "@/components/cabin/ui";
import { Paper } from "@/components/cabin/paper/sheet";
import { useNarrow } from "../screen";
import { Press } from "./Press";
import "../session/room.css";
import "./desk.css";

export interface AtDeskProps {
  /** The interviewer across the desk, or the round table. Left out when nobody is there. */
  who?: InterviewerId | "table";
  state?: PegState;
  /** The sheet lying in front of them. */
  sheet?: ReactNode;
  /** The stamp comes down on it. */
  stamping?: boolean;
  /** The words, under the scene. */
  children: ReactNode;
}

/** The room you were just in, in the same place and at the same size, with your evaluation sheet on the table. */
export function AtDesk({ who, state = "idle", sheet, stamping = false, children }: AtDeskProps) {
  const narrow = useNarrow();
  const table = who === "table";
  return (
    <div className="c-stage r-room ev-room" data-empty={who ? undefined : ""}>
      <div className="r-side">
        <Press on={stamping} view={table ? "above" : "front"} className="ev-stage">
          <div className="ev-frame" data-sheet={sheet ? "" : undefined} data-table={table ? "" : undefined}>
            <div className="ev-camera">
              {/* Who sat with you is not known until the report is here, so the table has no name plates. */}
              {table ? <TableScene peers={["kabir", "meera", "aarav"]} labels={false} />
                : <><div className="r-scene"><DeskScene who={who ?? "priya"} state={state} present={!!who} crop={narrow ? "close" : "wide"} /></div><div className="ev-wood" /></>}
            </div>
          </div>
          {sheet && <div className={table ? "ev-lie ev-lie-flat" : "ev-lie"} aria-hidden inert><Paper className="ev-plane">{sheet}</Paper></div>}
        </Press>
        <div className="r-words ev-words">{children}</div>
      </div>
    </div>
  );
}

/** What is said under the scene, and the ways on. */
export function Words({ title, text, role, children }: { title: string; text: string; role: "status" | "alert"; children?: ReactNode }) {
  return (
    <div role={role}>
      <h1 className="c-title">{title}</h1>
      <p className="c-lead">{text}</p>
      {children && <div className="ev-words-go">{children}</div>}
    </div>
  );
}
