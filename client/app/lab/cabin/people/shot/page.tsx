"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import type { Face, Treatment } from "../../_people/face";
import { KEY_FROM } from "../../_scene/set";
import { PEOPLE, type PegId } from "../../_ui/people";
import { DESK, VIEWS, type View, type ViewName } from "../views";

/* One person on a clear ground, in the studio's light: what the pictures in public/people/pic are made from.
   A body's picture carries its own soft shadow (see `shadow` in views.ts): it is the figure's own outline, blurred, so it is
   soft at any size and costs the screens that show it nothing.
   ?who=priya&view=stand|desk|top|face  &layer=body|head  &face=calm|speak|think|blink  &nod= &turn= &tilt= (the head)  &yaw= (the figure)
   &soft=1 (her softer head, where she has one)  &theme=light|dusk|dark with &light=room (the cabin's light at that hour, not the studio's)
   &zoom=3&dy=0.52 (a closer look from the same camera: three times nearer, aimed 0.52 m higher; only for looking, the pictures are never taken so)
   The page says when it is ready in window.__ready, and window.__shot() returns the picture as a WebP data URL. */

const Stage = dynamic(() => import("../Sheets").then((m) => m.Posed), { ssr: false });
declare global { interface Window { __ready?: boolean; __shot?: () => string } }

/** Where the room's key light throws a shadow: for each unit of height, this far to the right and this far towards the camera (it stands at the left front, so shadows fall right and back). */
const SLIDE = [-KEY_FROM[0] / KEY_FROM[1], -KEY_FROM[2] / KEY_FROM[1]];
/** How much of the floor's depth shows in a picture taken from nearly level. */
const FLAT = 0.14;

/** Draws the figure's soft shadow, before the figure itself is drawn over it. */
function shade(c: CanvasRenderingContext2D, figure: HTMLCanvasElement, { w, h, shadow }: View) {
  const cut = document.createElement("canvas"), k = cut.getContext("2d");
  if (!k || !shadow) return;
  cut.width = w; cut.height = h;
  k.drawImage(figure, 0, 0, w, h);
  k.globalCompositeOperation = "source-in"; k.fillRect(0, 0, w, h); // the figure as a black shape
  const line = shadow.line ?? 0;
  c.save();
  if (shadow.on === "floor") {
    // what stands on the floor (shoes, a hem) thrown down on it the way the room's light throws it: each row slides sideways by its height, and lies nearly flat
    const back = SLIDE[1] < 0 ? FLAT : -FLAT;
    c.filter = "blur(5px)"; c.globalAlpha = 0.46;
    c.transform(1, 0, -SLIDE[0], back, SLIDE[0] * line, line * (1 - back));
    c.drawImage(cut, 0, line - 84, w, 90, 0, line - 84, w, 90);
  } else if (shadow.on === "desk") {
    // the forearms on the desk: only below its far edge, where there is a desk to fall on
    c.beginPath(); c.rect(0, line, w, h - line); c.clip();
    c.filter = "blur(5px)"; c.globalAlpha = 0.4;
    c.drawImage(cut, Math.round(SLIDE[0] * 30), Math.round(SLIDE[1] * 6)); // beside them, away from the light, and a little behind
  } else {
    // seen from above the shadow is all round the figure, so that the picture can be turned to face any way
    c.filter = "blur(7px)"; c.globalAlpha = 0.42;
    c.drawImage(cut, 0, 0);
  }
  c.restore();
}

function Shot() {
  const q = useSearchParams(), num = (k: string, d = 0) => Number(q.get(k) ?? d);
  const who = (q.get("who") ?? "priya") as PegId, name = (q.get("view") ?? "stand") as ViewName, view: View = VIEWS[name] ?? VIEWS.stand;
  const layer = (q.get("layer") as "body" | "head" | null) ?? undefined;
  // to look closer from the same side: the camera and what it looks at both move up by `dy`, and `zoom` times less fits the picture
  const zoom = num("zoom", 1), dy = num("dy"), [ax, ay, az] = view.at, [fx, fy, fz] = view.from;
  const shown: View = zoom === 1 && !dy ? view : { ...view, tall: view.tall / zoom, at: [ax, ay + dy, az], from: [fx, fy + dy, fz] };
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
      if (view.shadow && layer !== "head") shade(c, gl, view);
      c.drawImage(gl, 0, 0, view.w, view.h);
      return out.toDataURL("image/webp", 0.9);
    };
    // two frames, so that what is read back is the figure and not the empty stage
    const id = requestAnimationFrame(() => requestAnimationFrame(() => { window.__ready = true; }));
    return () => cancelAnimationFrame(id);
  }, [ready, view, layer]);

  if (!(who in PEOPLE)) return <p>Nobody is called {who}.</p>;
  return (
    <div ref={box} style={{ width: view.w, height: view.h, background: q.get("ground") ?? "transparent" }}>
      <Stage
        who={who} view={shown} desk={view.desk ? DESK : undefined} yaw={num("yaw", view.yaw)}
        layer={layer} soft={q.has("soft")} room={q.get("light") === "room"} face={(q.get("face") as Face | null) ?? "calm"} treatment={(q.get("treat") as Treatment | null) ?? undefined}
        nod={num("nod")} turn={num("turn")} tilt={num("tilt")} onReady={() => setReady(true)}
      />
    </div>
  );
}

export default function Page() {
  return <Suspense><Shot /></Suspense>;
}
