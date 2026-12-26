"use client";

import { useEffect, useRef, type RefObject } from "react";

export interface SelfViewProps {
  /** Null when the camera is off or not allowed: a plain outline with their initials stands in. */
  stream: MediaStream | null;
  name?: string;
  /** Gives the camera checks something to look at. */
  video?: RefObject<HTMLVideoElement | null>;
  className?: string;
}

/** You: your own camera, mirrored. */
export function SelfView({ stream, name = "", video, className = "" }: SelfViewProps) {
  const own = useRef<HTMLVideoElement>(null);
  const ref = video ?? own;
  useEffect(() => { if (ref.current) ref.current.srcObject = stream; }, [ref, stream]);
  if (stream) return <div className={`s-self ${className}`}><video ref={ref} autoPlay muted playsInline aria-label="Your camera" /></div>;
  const initials = name.trim().split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <div className={`s-self ${className}`} role="img" aria-label="Your camera is off" title="Camera off">
      <svg viewBox="0 0 120 90" aria-hidden>
        <circle cx="60" cy="38" r="24" />
        <path d="M16 90c3-17 21-24 44-24s41 7 44 24z" />
        <text x="60" y="46" textAnchor="middle">{initials}</text>
      </svg>
    </div>
  );
}
