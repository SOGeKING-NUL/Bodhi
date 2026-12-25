"use client";

import { useEffect, useRef } from "react";
import { PAINT, SET } from "../_ui";

/** Your own camera, mirrored. Without a real one (the lab states) you are a figure like everyone else. */
export function SelfView({ stream, className }: { stream: MediaStream | null; className?: string }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => { if (video.current) video.current.srcObject = stream; }, [stream]);
  return (
    <div className={`s-self ${className ?? ""}`} role="img" aria-label="Your camera">
      {stream ? <video ref={video} autoPlay muted playsInline /> : (
        <svg viewBox="0 0 120 90" aria-hidden>
          <rect width="120" height="90" fill={SET.wall} />
          <rect y="62" width="120" height="28" fill={SET.wallLow} />
          <path d="M32 90 L38 66 Q40 56 50 55 H70 Q80 56 82 66 L88 90 Z" fill={SET.plateLine} />
          <path d="M65 55 H70 Q80 56 82 66 L88 90 H70 Z" fill="black" opacity=".13" />
          <circle cx="60" cy="36" r="21" fill={PAINT.wood} />
          <path d="M60 15 A7 21 0 0 1 60 57 A21 21 0 0 0 60 15 Z" fill="black" opacity=".13" />
          <path d="M39.2 33 A21 21 0 0 1 80.8 33 Q73 24 58 26 Q46 27 39.2 33 Z" fill={PAINT.hair} />
          <g fill={PAINT.ink}><circle cx="54.6" cy="38" r="2.1" /><circle cx="65.4" cy="38" r="2.1" /></g>
        </svg>
      )}
    </div>
  );
}
