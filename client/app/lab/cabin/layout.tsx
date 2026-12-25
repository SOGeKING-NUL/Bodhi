import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Anek_Devanagari, Anek_Latin, Mukta, Red_Hat_Mono, Red_Hat_Text } from "next/font/google";
import { SET_CSS } from "./_ui/paint";
import "./theme.css";

// Anek, by Ek Type in Mumbai: the Latin and the Devanagari are one design, so a headline in English, Hinglish or Hindi is one voice.
const display = Anek_Latin({ subsets: ["latin"], axes: ["wdth"], variable: "--font-display", display: "swap" });
const displayHindi = Anek_Devanagari({ subsets: ["devanagari"], axes: ["wdth"], variable: "--font-display-hi", display: "swap", preload: false });
const text = Red_Hat_Text({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-text", display: "swap" });
const mono = Red_Hat_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-mono", display: "swap" });
// Red Hat has no Devanagari, so Hindi falls through to Mukta in the same stack.
const hindi = Mukta({ subsets: ["devanagari"], weight: ["400", "500", "600", "700"], variable: "--font-hindi", display: "swap", preload: false });

export const metadata: Metadata = { title: "Bodhi lab: Cabin" };

export default function CabinLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`t-cabin ${display.variable} ${displayHindi.variable} ${text.variable} ${mono.variable} ${hindi.variable}`}>
      <style dangerouslySetInnerHTML={{ __html: SET_CSS }} />
      {children}
    </div>
  );
}
