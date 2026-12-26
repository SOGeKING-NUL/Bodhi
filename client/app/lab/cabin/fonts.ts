import { Mukta, Red_Hat_Display, Red_Hat_Mono, Red_Hat_Text } from "next/font/google";

// The three Red Hat faces are variable, so each is one file whatever weights the styles ask for. Mono sets a few small labels, so it waits its turn.
const display = Red_Hat_Display({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const text = Red_Hat_Text({ subsets: ["latin"], variable: "--font-text", display: "swap" });
const mono = Red_Hat_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap", preload: false });
// Red Hat has no Devanagari, so Hindi falls through to Mukta in every stack: one weight to read, one for headlines and labels.
// Not preloaded: it is fetched the first time there is Hindi on the page.
const hindi = Mukta({ subsets: ["devanagari"], weight: ["400", "700"], variable: "--font-hindi", display: "swap", preload: false });

/** Put this on the `t-cabin` element. It carries --font-display, --font-text, --font-mono and --font-hindi. (The paperwork has its own: _paper/fonts.ts.) */
export const cabinFonts = [display, text, mono, hindi].map((f) => f.variable).join(" ");
