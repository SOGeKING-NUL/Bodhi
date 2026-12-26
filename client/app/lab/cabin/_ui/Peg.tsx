"use client";

import { use } from "react";
import "./people.css";
import { PicturesReady } from "./Near";
import { picture, type PegId, type PegState } from "./people";

/* A person is a picture of their clay figurine, in the box the old peg stood in: 64 by 104, feet on y = 100, centred
   on x = 32. The body and the head are two pictures of the same size, so that the head can tilt on the neck.
   The body's picture has its own soft shadow at the feet. */
/** Where the neck joint is in that box (see `stand` in people/views.ts). The head turns about it. */
const NECK = { x: 32, y: 29.4 };

/** The figure as an SVG group, for placing inside a scene. */
export function PegArt({ who, state = "idle", hop }: { who: PegId; state?: PegState; hop?: number }) {
  const ready = use(PicturesReady);
  return (
    <g className="c-peg-art" data-state={state}>
      {/* A new key restarts the hop. */}
      <g key={hop} className="c-peg-hop" data-hop={hop ? "" : undefined}>
        <g className="c-peg-bob c-fig">
          {ready && <image href={picture(who, "stand-body")} width="64" height="104" />}
          <g transform={`translate(${NECK.x} ${NECK.y})`}>
            <g className="c-peg-head">{ready && <image href={picture(who, "stand-head")} x={-NECK.x} y={-NECK.y} width="64" height="104" />}</g>
          </g>
        </g>
        <g className="c-peg-arcs" fill="none" stroke="var(--lamp-mark)" strokeWidth="1.8" strokeLinecap="round">
          <path d="M18.6 11.4 Q15.8 17 18.6 22.6" />
          <path d="M45.4 11.4 Q48.2 17 45.4 22.6" />
        </g>
      </g>
    </g>
  );
}

export interface PegProps {
  who: PegId;
  /** Width in px. The height is 1.625 times that. */
  size?: 32 | 48 | 72 | 120;
  state?: PegState;
  /** Change this number to make the figure hop once. */
  hop?: number;
  /** Read out for screen readers. Leave out when a name is already next to the figure. */
  label?: string;
  className?: string;
}

/** A person: their clay figurine, standing, a little turned. */
export function Peg({ who, size = 72, state, hop, label, className }: PegProps) {
  return (
    <svg className={`c-peg ${className ?? ""}`} width={size} height={size * 1.625} viewBox="0 0 64 104" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <PegArt who={who} state={state} hop={hop} />
    </svg>
  );
}
