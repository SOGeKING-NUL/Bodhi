"use client";

import type { ReactNode } from "react";
import { DeskScene, TableScene, type InterviewerId, type PegId, type PegState } from "../../_ui";
import { Paper } from "../../_paper/sheet";
import { useNarrow } from "../../session/useMedia";
import { Press } from "./Press";
import "../../session/room.css";
import "./desk.css";

export interface AtDeskProps {
  /** The interviewer across the desk, or the three peers of a round table. */
  who: InterviewerId | readonly [PegId, PegId, PegId];
  state?: PegState;
  /** False when there was nobody to mark it: empty chairs. */
  present?: boolean;
  /** The sheet lying in front of them. */
  sheet?: ReactNode;
  /** The stamp comes down on it. */
  stamping?: boolean;
  /** The words, under the scene. */
  children: ReactNode;
}

/** The room you were just in, in the same place and at the same size, with your evaluation sheet on the table. */
export function AtDesk({ who, state = "idle", present = true, sheet, stamping = false, children }: AtDeskProps) {
  const narrow = useNarrow();
  const desk = typeof who === "string";
  return (
    <div className="c-stage r-room ev-room">
      <div className="r-side">
        <Press on={stamping} view={desk ? "front" : "above"} className="ev-stage">
          <div className="ev-frame" data-sheet={sheet ? "" : undefined} data-table={desk ? undefined : ""}>
            <div className="ev-camera">
              {desk
                ? <><div className="r-scene"><DeskScene who={who} state={state} present={present} crop={narrow ? "close" : "wide"} /></div><div className="ev-wood" /></>
                : <TableScene peers={who} present={present ? undefined : []} />}
            </div>
          </div>
          {sheet && <div className={desk ? "ev-lie" : "ev-lie ev-lie-flat"} aria-hidden inert><Paper className="ev-plane">{sheet}</Paper></div>}
        </Press>
        <div className="r-words ev-words">{children}</div>
      </div>
    </div>
  );
}
