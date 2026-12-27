import { workAsyncStorage } from "next/dist/server/app-render/work-async-storage.external";
import { preload } from "react-dom";
import { FILES, FOLDER } from "./Plate";

/** On the server, puts the 3D stage's files into the page it sends, so that a laptop's browser fetches them with the page's first scripts instead of
    waiting until React reaches the scene. next/dynamic does the same for whatever it renders on the server, but for every screen: a phone plays the
    film (Film.tsx) and must not fetch them. Which files they are only Next knows; if it stops saying so, they are fetched a little later, that is all. */
export function Early() {
  if (typeof window !== "undefined") return null;
  const page = workAsyncStorage.getStore();
  const files = Object.entries(page?.reactLoadableManifest ?? {}).flatMap(([key, entry]) => (key.endsWith("-> ./Stage") ? entry.files : []));
  for (const file of new Set(files)) if (file.endsWith(".js")) preload(`${page?.assetPrefix ?? ""}/_next/${encodeURI(file)}`, { as: "script", fetchPriority: "low", media: "(min-width: 900px)" });
  // and for a phone, the first picture of its film. Which time of day a visitor has chosen the server cannot know; the first visit follows the phone's own setting (the layouts' script)
  for (const time of ["light", "dark"] as const) preload(FOLDER + FILES[time].avif[1], { as: "image", type: "image/avif", fetchPriority: "high", media: `(max-width: 899px) and (prefers-color-scheme: ${time})` });
  return null;
}
