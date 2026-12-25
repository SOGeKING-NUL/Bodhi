import type { ReactNode } from "react";
import { Anek_Devanagari, Anek_Latin, Mukta, Red_Hat_Mono, Red_Hat_Text } from "next/font/google";
import { SET_CSS } from "@/app/lab/cabin/_ui/paint";
import "@/app/lab/_theme/palette.css";
import "@/app/lab/_theme/palettes.css";
import "@/app/lab/cabin/theme.css";

// Anek, by Ek Type in Mumbai: the Latin and the Devanagari are one design, so a headline in English, Hinglish or Hindi is one voice.
const display = Anek_Latin({ subsets: ["latin"], axes: ["wdth"], variable: "--font-display", display: "swap" });
const displayHindi = Anek_Devanagari({ subsets: ["devanagari"], axes: ["wdth"], variable: "--font-display-hi", display: "swap", preload: false });
const text = Red_Hat_Text({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-text", display: "swap" });
const mono = Red_Hat_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-mono", display: "swap" });
// Red Hat has no Devanagari, so Hindi falls through to Mukta in the same stack.
const hindi = Mukta({ subsets: ["devanagari"], weight: ["400", "500", "600", "700"], variable: "--font-hindi", display: "swap", preload: false });

// Runs before the first paint, so a dark page never flashes light. `?theme=dusk` in the address wins, for sharing a view.
const FIRST = `(function(){var r=document.currentScript.parentElement,t=new URLSearchParams(location.search).get("theme");
var ok=function(v){return v==="dark"||v==="light"||v==="dusk"};
if(!ok(t)){try{t=localStorage.getItem("bodhi-theme")}catch(e){}}
if(!ok(t))t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";r.dataset.theme=t})()`;

/** Every real page: the palette and the time of day on the outside, the Cabin theme inside. The attribute names are what the shared styles and code look for. */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div data-lab="" data-palette="kajal" suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: FIRST }} />
      <div className={`t-cabin ${display.variable} ${displayHindi.variable} ${text.variable} ${mono.variable} ${hindi.variable}`}>
        <style dangerouslySetInnerHTML={{ __html: SET_CSS }} />
        {children}
      </div>
    </div>
  );
}
