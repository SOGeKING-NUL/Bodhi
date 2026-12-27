import { player, type Say } from "./filmPlayer";
import { reel, type Ask } from "./filmReel";

/* The film's worker. It is the whole player, drawing on a canvas the page has handed over, or, for a browser in which that was never tried, only opens the pictures (Film.tsx decides). */
const page = self as unknown as { postMessage: (message: unknown, move?: Transferable[]) => void; onmessage: ((e: MessageEvent<{ say: Say } | { ask: Ask }>) => void) | null };

let show: ReturnType<typeof player> | undefined, pictures: ReturnType<typeof reel> | undefined;
page.onmessage = ({ data }) => {
  if ("ask" in data) (pictures ??= reel((answer, move) => page.postMessage(answer, move)))(data.ask);
  else (show ??= player((hear) => ({ ask: reel(hear), close: () => {} }), (heard) => page.postMessage(heard))).say(data.say);
};
