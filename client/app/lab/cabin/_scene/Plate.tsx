import type { CSSProperties } from "react";
import FILES from "../../../../public/film/files.json";
import { MODEL } from "./eye";

/* The first picture of the phones' film, as an ordinary image over the poster. It is in the page the server sends, so it is there with the first paint or just after,
   seconds before a slow phone has got through the page's scripts. The canvas (Film.tsx) then draws the same picture on the same spot, and this goes with the poster. */

export { FILES };
export const FOLDER = "/film/";
const TIMES = ["light", "dusk", "dark"] as const;
declare global { interface Window { /** The film's list, on its way since before React ran: its address, and what comes. */ __list?: [address: string, text: Promise<string>] } }

/** One for each time of day. film.css shows the right one, and as they are lazy the others are never fetched; nor is any on a wide screen, where no source fits. */
export function Plate() {
  const style = Object.fromEntries(Object.entries(MODEL).map(([k, v]) => [`--m${k}`, v]));
  return TIMES.map((time) => {
    const { box, avif, webp } = FILES[time], [x, y, w, h] = box;
    return (
      <picture key={time} className="cs-plate" data-time={time} style={{ ...style, "--x": x, "--y": y, "--w": w, "--h": h } as CSSProperties} suppressHydrationWarning>
        <source media="(max-width: 899px)" type="image/avif" srcSet={FOLDER + avif[1]} />
        <source media="(max-width: 899px)" type="image/webp" srcSet={FOLDER + webp[1]} />
        <img alt="" loading="lazy" decoding="async" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" />
      </picture>
    );
  });
}

/* Runs in the page the server sends, after the scene. It says when the picture is there, so that the drawing under it can go, and asks for the film's list.
   Chromium opens AVIF as fast as WebP and it is a third lighter; whether Safari can keep up with a film of it was not tried, so there the film is WebP. */
const FIRST = `(function(){var n=navigator,r=document.querySelector("[data-lab]"),t=r&&r.dataset.theme||"light",f=${JSON.stringify(Object.fromEntries(TIMES.map((t) => [t, { avif: FILES[t].avif[0], webp: FILES[t].webp[0] }])))};
if(!matchMedia("(max-width: 899px)").matches)return;
document.querySelectorAll(".cs-plate").forEach(function(p){var i=p.querySelector("img"),d=function(){if(i.naturalWidth>1)p.setAttribute("data-in","")};d();i.addEventListener("load",d)});
if(n.connection&&n.connection.saveData)return;
var u="${FOLDER}"+f[t]["userAgentData"in n?"avif":"webp"],p=fetch(u,{priority:"low"}).then(function(a){if(!a.ok)throw a.status;return a.text()});p.catch(function(){});__list=[u,p]})()`;
export const PlateScript = () => <script dangerouslySetInnerHTML={{ __html: FIRST }} />;
