// node components/cabin/landing/fonts/check.mjs [address]: is every Hindi word on the landing in the cut-down fonts (../hindi.ts)?
import { readFileSync } from "node:fs";
const words = (text) => new Set(text.match(/[\u0900-\u097F]+/g) ?? []);
const cut = words(readFileSync(new URL("../hindi.ts", import.meta.url), "utf8"));
const page = words((await (await fetch(process.argv[2] ?? "http://localhost:3210/")).text()).replace(/<script[\s\S]*?<\/script>/g, ""));
const missing = [...page].filter((w) => !cut.has(w));
console.log(missing.length ? `not in the fonts: ${missing.join(", ")}` : `all ${page.size} words are there: ${[...page].join(", ")}`);
process.exit(missing.length ? 1 : 0);
