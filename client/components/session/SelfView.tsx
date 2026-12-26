"use client";

import { useEffect, useRef, type RefObject } from "react";

/** Your own camera, mirrored. `video` gives the camera checks something to look at. */
export function SelfView({ stream, video, className = "" }: { stream: MediaStream; video?: RefObject<HTMLVideoElement | null>; className?: string }) {
  const own = useRef<HTMLVideoElement>(null);
  const ref = video ?? own;
  useEffect(() => { if (ref.current) ref.current.srcObject = stream; }, [ref, stream]);
  return <div className={`s-self ${className}`}><video ref={ref} autoPlay muted playsInline aria-label="Your camera" /></div>;
}
