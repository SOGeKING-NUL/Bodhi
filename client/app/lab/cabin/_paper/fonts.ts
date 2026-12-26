import { Archivo, Courier_Prime, Kalam, Libre_Barcode_128, Noto_Sans_Devanagari } from "next/font/google";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--f-archivo", display: "swap" });
const deva = Noto_Sans_Devanagari({ subsets: ["devanagari"], axes: ["wdth"], variable: "--f-deva", display: "swap", preload: false });
const courier = Courier_Prime({ subsets: ["latin"], weight: ["400", "700"], variable: "--f-courier", display: "swap" });
const kalam = Kalam({ subsets: ["latin", "devanagari"], weight: ["400", "700"], variable: "--f-kalam", display: "swap", preload: false });
const barcode = Libre_Barcode_128({ subsets: ["latin"], weight: "400", variable: "--f-barcode", display: "swap", preload: false });

// Hindi, handwriting and the barcode are not preloaded: on the landing the paper sits far below the first screen, and they were most of its font weight.
/** The type of the paperwork: what is printed on the form, what is typed into it, and what is written by hand. */
export const paperFonts = [archivo, deva, courier, kalam, barcode].map((f) => f.variable).join(" ");
