import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { PalettePicker } from "./_theme/PalettePicker";
import "./_theme/palette.css";
import "./_theme/palettes.css";
import { OPTIONS_CSS } from "./_theme/rooms";

/* Runs before the first paint, so a dark page never flashes light. `?theme=dusk` and `?palette=neel` in the address win, for sharing a view.
   Kajal is the colour the owner chose (25 Dec 2026); the other options stay switchable until the lab is deleted. */
const FIRST = `(function(){var r=document.currentScript.parentElement,t=new URLSearchParams(location.search).get("theme");
var ok=function(v){return v==="dark"||v==="light"||v==="dusk"};
if(!ok(t)){try{t=localStorage.getItem("bodhi-theme")}catch(e){}}
if(!ok(t))t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";r.dataset.theme=t;
var p=new URLSearchParams(location.search).get("palette");if(!p){try{p=localStorage.getItem("bodhi-palette")}catch(e){}}
if(!p)p="kajal";if(/^[a-z]+$/.test(p))r.dataset.palette=p})()`;

export default function LabLayout({ children }: { children: ReactNode }) {
  // The lab shows made-up people and scores, so a production build leaves it out unless NEXT_PUBLIC_LAB=1 (the local review copy sets it).
  if (process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_LAB !== "1") notFound();
  return (
    <div data-lab="" suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: FIRST }} />
      <style dangerouslySetInnerHTML={{ __html: OPTIONS_CSS }} />
      {children}
      <PalettePicker />
    </div>
  );
}
