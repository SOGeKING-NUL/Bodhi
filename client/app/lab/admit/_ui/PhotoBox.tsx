"use client";

import { useEffect, useRef } from "react";
import { cx } from "./cx";

export interface PhotoBoxProps { stream?: MediaStream | null; /** printed in the empty box */ empty?: string; caption?: string; size?: "sm" | "md"; className?: string }

/** The camera preview, framed like the photograph box on a form. The picture is mirrored and never leaves the page. */
export function PhotoBox({ stream, empty = "Camera off", caption, size = "md", className }: PhotoBoxProps) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => { if (video.current) video.current.srcObject = stream ?? null; }, [stream]);
  return (
    <figure className={cx("photo", size === "sm" && "photo--sm", className)}>
      <span className="photo__box">
        {stream ? <video ref={video} autoPlay muted playsInline aria-label="Your camera" /> : <span className="label">{empty}</span>}
      </span>
      {caption && <figcaption className="label">{caption}</figcaption>}
    </figure>
  );
}
