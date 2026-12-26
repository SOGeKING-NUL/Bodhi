import { Archivo, Courier_Prime, Kalam, Libre_Barcode_128 } from "next/font/google";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--f-archivo", display: "swap", preload: false });
const courier = Courier_Prime({ subsets: ["latin"], weight: ["400", "700"], variable: "--f-courier", display: "swap", preload: false });
const kalam = Kalam({ subsets: ["latin", "devanagari"], weight: ["400", "700"], variable: "--f-kalam", display: "swap", preload: false });
const barcode = Libre_Barcode_128({ subsets: ["latin"], weight: "400", variable: "--f-barcode", display: "swap", preload: false });

// Nothing here is preloaded: on the landing the paper sits far below the first screen, and no page starts on it.
// Hindi on paper uses the site's Mukta (--font-hindi) instead of a second Devanagari family, which was 202 KB for one line.
/** The type of the paperwork: what is printed on the form, what is typed into it, and what is written by hand. */
export const paperFonts = [archivo, courier, kalam, barcode].map((f) => f.variable).join(" ");
