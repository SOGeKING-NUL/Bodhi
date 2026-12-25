import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Anek_Devanagari, Instrument_Serif } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { AUTH_ON } from "@/lib/api";
import "./globals.css";

// One family for English and Hindi, so a Hinglish sentence does not change typeface halfway.
const anek = Anek_Devanagari({ subsets: ["latin", "devanagari"], variable: "--font-anek", display: "swap" });
const instrument = Instrument_Serif({ subsets: ["latin"], weight: "400", variable: "--font-instrument", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Bodhi: practise interviews and group discussions out loud", template: "%s | Bodhi" },
  description: "Spoken mock interviews and placement-style group discussions for students and professionals in India, in English, Hinglish or Hindi.",
};
export const viewport: Viewport = { themeColor: "#faf6f0" };

export default function RootLayout({ children }: { children: ReactNode }) {
  const page = (
    <html lang="en-IN" className={`${anek.variable} ${instrument.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
  return AUTH_ON ? (
    <ClerkProvider signInFallbackRedirectUrl="/home" signUpFallbackRedirectUrl="/home" appearance={{ variables: { colorPrimary: "#ad4e2b" } }}>
      {page}
    </ClerkProvider>
  ) : page;
}
