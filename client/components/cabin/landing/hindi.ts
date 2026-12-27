import localFont from "next/font/local";

/* The landing says two things in Hindi, and full Mukta is 130 KB for them. These are the same two faces cut down to those words
   (pyftsubset --text, all layout features kept, so the conjuncts are whole):
     400  हिन्दी
     700  हिन्दी, मूल्यांकन पत्रक
   A new Hindi word on the landing needs a new cut: a letter that is missing falls back to a system font. `node components/cabin/landing/fonts/check.mjs <address>` finds one. */
const hindi = localFont({
  src: [{ path: "./fonts/mukta-400.woff2", weight: "400" }, { path: "./fonts/mukta-700.woff2", weight: "700" }],
  variable: "--font-hindi", display: "swap", preload: false, adjustFontFallback: false, declarations: [{ prop: "unicode-range", value: "U+0900-097F, U+200C-200D" }],
});

/** For a `contents` wrapper round the landing. `c-fonts` (theme.css) works the font stacks out again with this Hindi in them. */
export const landingFonts = `contents c-fonts ${hindi.variable}`;
