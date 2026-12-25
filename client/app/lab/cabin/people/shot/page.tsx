"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import type { Face, Treatment } from "../../_people/face";
import { PEOPLE, type PegId } from "../../_ui/people";
import { DESK, VIEWS, type View, type ViewName } from "../views";

/* One person on a clear ground, in the studio's light: what the pictures in public/people/pic are made from.
   ?who=priya&view=stand|desk|top|face  &layer=body|head  &face=calm|speak|think|blink  &nod= &turn= &tilt= (the head)  &yaw= (the figure)
   The page says when it is ready in window.__ready, and window.__shot() returns the picture as a WebP data URL. */

const Stage = dynamic(() => import("../Sheets").then((m) => m.Posed), { ssr: false });
declare global { interface Window { __ready?: boolean; __shot?: () => string } }

function Shot() {
  const q = useSearchParams(), num = (k: string, d = 0) => Number(q.get(k) ?? d);
  const who = (q.get("who") ?? "priya") as PegId, name = (q.get("view") ?? "stand") as ViewName, view: View = VIEWS[name] ?? VIEWS.stand;
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!ready) return;
    window.__shot = () => {
      const gl = box.current?.querySelector("canvas"), out = document.createElement("canvas");
      if (!gl) return "";
      out.width = view.w; out.height = view.h;
      const c = out.getContext("2d");
      if (!c) return "";
      c.imageSmoothingQuality = "high";
      c.drawImage(gl, 0, 0, view.w, view.h);
      return out.toDataURL("image/webp", 0.9);
    };
    // two frames, so that what is read back is the figure and not the empty stage
    const id = requestAnimationFrame(() => requestAnimationFrame(() => { window.__ready = true; }));
    return () => cancelAnimationFrame(id);
  }, [ready, view]);

  if (!(who in PEOPLE)) return <p>Nobody is called {who}.</p>;
  return (
    <div ref={box} style={{ width: view.w, height: view.h, background: q.get("ground") ?? "transparent" }}>
      <Stage
        who={who} view={view} desk={view.desk ? DESK : undefined} yaw={num("yaw", view.yaw)}
        layer={(q.get("layer") as "body" | "head" | null) ?? undefined} face={(q.get("face") as Face | null) ?? "calm"} treatment={(q.get("treat") as Treatment | null) ?? undefined}
        nod={num("nod")} turn={num("turn")} tilt={num("tilt")} onReady={() => setReady(true)}
      />
    </div>
  );
}

export default function Page() {
  return <Suspense><Shot /></Suspense>;
}
