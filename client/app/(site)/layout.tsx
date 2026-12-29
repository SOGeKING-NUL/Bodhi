import type { ReactNode } from "react";
import { cabinFonts } from "@/components/cabin/theme/fonts";
import { Visits } from "@/components/Visits";
import { SET_CSS } from "@/components/cabin/ui/paint";
import "@/components/cabin/theme/palette.css";
import "@/components/cabin/theme/theme.css";

// Runs before the first paint, so a dark page never flashes light. `?theme=dusk` in the address wins, for sharing a view.
const FIRST = `(function(){var r=document.currentScript.parentElement,t=new URLSearchParams(location.search).get("theme");
var ok=function(v){return v==="dark"||v==="light"||v==="dusk"};
if(!ok(t)){try{t=localStorage.getItem("bodhi-theme")}catch(e){}}
if(!ok(t))t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";r.dataset.theme=t})()`;

/** Every real page: the palette and the time of day on the outside, the Cabin theme inside. The attribute names are what the shared styles and code look for. */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div data-site="" suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: FIRST }} />
      <div className={`t-cabin ${cabinFonts}`}>
        <style dangerouslySetInnerHTML={{ __html: SET_CSS }} />
        {children}
        <Visits />
      </div>
    </div>
  );
}
